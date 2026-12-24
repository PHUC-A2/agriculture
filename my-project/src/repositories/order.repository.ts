import type { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `orders` (+ `order_items`, `payments`, `payment_histories`,
 * `order_status_histories`, `inventory_histories`) cho T05.4 và T06 (UC12–UC15).
 *
 * Toàn bộ thao tác tạo đơn / hủy đơn được gói trong Prisma Transaction để bảo toàn dữ liệu.
 */

/** Lỗi nghiệp vụ khi tồn kho thay đổi trong lúc đặt hàng (dùng để rollback giao dịch). */
export class OrderStockError extends Error {
  constructor(public readonly productName: string) {
    super(`Sản phẩm "${productName}" không đủ tồn kho.`);
    this.name = "OrderStockError";
  }
}

/** Lỗi nghiệp vụ khi đơn hàng không còn ở trạng thái cho phép hủy. */
export class OrderStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderStateError";
  }
}

const ORDER_SUMMARY_INCLUDE = {
  items: { select: { productName: true, productImage: true, quantity: true }, orderBy: { id: "asc" } },
} satisfies Prisma.OrderInclude;

const ORDER_DETAIL_INCLUDE = {
  items: { orderBy: { id: "asc" } },
  payment: true,
  statusHistory: { orderBy: { createdAt: "asc" } },
} satisfies Prisma.OrderInclude;

export type OrderSummaryRecord = Prisma.OrderGetPayload<{ include: typeof ORDER_SUMMARY_INCLUDE }>;
export type OrderDetailRecord = Prisma.OrderGetPayload<{ include: typeof ORDER_DETAIL_INCLUDE }>;

export type OrderTransactionItem = {
  productId: string;
  productName: string;
  productImage: string | null;
  unit: string;
  unitPrice: bigint;
  quantity: number;
};

export type CreateOrderTransactionInput = {
  orderCode: string;
  userId: string;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note: string | null;
  paymentMethod: PaymentMethod;
  subtotal: bigint;
  shippingFee: bigint;
  totalAmount: bigint;
  items: OrderTransactionItem[];
  transferContent: string;
  qrCodeUrl: string | null;
  /** Snapshot thông tin ngân hàng nhận tiền (JSON) để đổi cấu hình không ảnh hưởng đơn cũ. */
  paymentNote: string | null;
  cartId: string;
};

/** Đếm số đơn trong ngày theo tiền tố mã đơn để sinh số thứ tự (T05.4). */
export function countOrdersByCodePrefix(prefix: string): Promise<number> {
  return prisma.order.count({ where: { orderCode: { startsWith: prefix } } });
}

/**
 * Tạo đơn hàng + chi tiết + thanh toán + lịch sử trong một giao dịch.
 * Trừ tồn kho bằng `updateMany` có điều kiện `stockQuantity >= quantity` để chống bán vượt tồn;
 * nếu không cập nhật được dòng nào thì ném `OrderStockError` để rollback toàn bộ giao dịch.
 */
export async function createOrderWithItems(input: CreateOrderTransactionInput): Promise<string> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderCode: input.orderCode,
        userId: input.userId,
        recipientName: input.recipientName,
        recipientPhone: input.recipientPhone,
        shippingAddress: input.shippingAddress,
        note: input.note,
        subtotal: input.subtotal,
        shippingFee: input.shippingFee,
        totalAmount: input.totalAmount,
        paymentMethod: input.paymentMethod,
        status: "PENDING_CONFIRMATION",
      },
      select: { id: true },
    });

    for (const item of input.items) {
      await tx.orderItem.create({
        data: {
          orderId: order.id,
          productId: item.productId,
          productName: item.productName,
          productImage: item.productImage,
          unit: item.unit,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          subtotal: item.unitPrice * BigInt(item.quantity),
        },
      });

      const current = await tx.product.findUnique({
        where: { id: item.productId },
        select: { stockQuantity: true },
      });
      const quantityBefore = current?.stockQuantity ?? 0;

      const updated = await tx.product.updateMany({
        where: {
          id: item.productId,
          status: "ACTIVE",
          stockQuantity: { gte: item.quantity },
        },
        data: { stockQuantity: { decrement: item.quantity } },
      });
      if (updated.count === 0) {
        throw new OrderStockError(item.productName);
      }

      await tx.inventoryHistory.create({
        data: {
          productId: item.productId,
          orderId: order.id,
          changeType: "ORDER",
          quantityBefore,
          quantityChange: -item.quantity,
          quantityAfter: quantityBefore - item.quantity,
          note: `Xuất kho theo đơn ${input.orderCode}`,
          changedBy: input.userId,
        },
      });
    }

    const payment = await tx.payment.create({
      data: {
        orderId: order.id,
        paymentMethod: input.paymentMethod,
        amount: input.totalAmount,
        status: "PENDING",
        transferContent: input.transferContent,
        qrCodeUrl: input.qrCodeUrl,
        note: input.paymentNote,
      },
      select: { id: true },
    });

    await tx.paymentHistory.create({
      data: {
        paymentId: payment.id,
        oldStatus: null,
        newStatus: "PENDING",
        action: "CREATE",
        amount: input.totalAmount,
        note:
          input.paymentMethod === "QR"
            ? "Khởi tạo thanh toán QR — chờ ADMIN xác nhận đã nhận tiền."
            : "Khởi tạo thanh toán COD — chưa thanh toán vì chưa nhận hàng.",
        changedBy: input.userId,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        oldStatus: null,
        newStatus: "PENDING_CONFIRMATION",
        changedBy: input.userId,
        note: "Khách hàng tạo đơn hàng.",
      },
    });

    await tx.cartItem.deleteMany({ where: { cartId: input.cartId } });

    return order.id;
  });
}

export function findOrderDetailById(orderId: string): Promise<OrderDetailRecord | null> {
  return prisma.order.findUnique({ where: { id: orderId }, include: ORDER_DETAIL_INCLUDE });
}

export type ListOrdersParams = {
  userId: string;
  status?: Prisma.OrderWhereInput["status"];
  page: number;
  pageSize: number;
};

export async function listOrdersByUser(
  params: ListOrdersParams,
): Promise<{ items: OrderSummaryRecord[]; total: number }> {
  const where: Prisma.OrderWhereInput = {
    userId: params.userId,
    ...(params.status ? { status: params.status } : {}),
  };
  const skip = (params.page - 1) * params.pageSize;

  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: params.pageSize,
      include: ORDER_SUMMARY_INCLUDE,
    }),
    prisma.order.count({ where }),
  ]);

  return { items, total };
}

/** Đếm số đơn của một người dùng theo từng trạng thái (T07.1 — tổng quan tài khoản). */
export async function countOrdersByStatusForUser(
  userId: string,
): Promise<Map<OrderStatus, number>> {
  const groups = await prisma.order.groupBy({
    by: ["status"],
    where: { userId },
    _count: { _all: true },
  });
  return new Map(groups.map((group) => [group.status, group._count._all]));
}

/** Đếm tổng số đơn của một người dùng (T09.3 — chặn xóa khách hàng đã có giao dịch). */
export function countOrdersForUser(userId: string): Promise<number> {
  return prisma.order.count({ where: { userId } });
}

/** T08.1 — Đếm toàn bộ đơn hàng theo từng trạng thái (dashboard quản trị). */
export async function countAllOrdersByStatus(): Promise<Map<OrderStatus, number>> {
  const groups = await prisma.order.groupBy({ by: ["status"], _count: { _all: true } });
  return new Map(groups.map((group) => [group.status, group._count._all]));
}

/** T08.1 — Danh sách đơn hàng gần đây cho dashboard quản trị. */
export function listRecentOrders(limit: number): Promise<OrderSummaryRecord[]> {
  return prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: ORDER_SUMMARY_INCLUDE,
  });
}

/**
 * Hủy đơn hàng trong một giao dịch: chỉ cho phép khi đang `PENDING_CONFIRMATION`,
 * hoàn tồn kho (change_type `CANCEL`) và ghi lịch sử trạng thái.
 */
export async function cancelOrderTransaction(
  orderId: string,
  userId: string,
  cancelledAt: Date,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        orderCode: true,
        status: true,
        items: { select: { productId: true, quantity: true, productName: true } },
      },
    });
    if (!order) {
      throw new OrderStateError("Không tìm thấy đơn hàng.");
    }
    if (order.status !== "PENDING_CONFIRMATION") {
      throw new OrderStateError("Chỉ có thể hủy đơn hàng đang chờ xác nhận.");
    }

    const updated = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING_CONFIRMATION" },
      data: { status: "CANCELLED", cancelledAt },
    });
    if (updated.count === 0) {
      throw new OrderStateError("Chỉ có thể hủy đơn hàng đang chờ xác nhận.");
    }

    for (const item of order.items) {
      if (!item.productId) continue;
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { stockQuantity: true },
      });
      if (!product) continue;

      const quantityBefore = product.stockQuantity;
      await tx.product.update({
        where: { id: item.productId },
        data: { stockQuantity: { increment: item.quantity } },
      });
      await tx.inventoryHistory.create({
        data: {
          productId: item.productId,
          orderId,
          changeType: "CANCEL",
          quantityBefore,
          quantityChange: item.quantity,
          quantityAfter: quantityBefore + item.quantity,
          note: `Hoàn kho do hủy đơn ${order.orderCode}`,
          changedBy: userId,
        },
      });
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        oldStatus: "PENDING_CONFIRMATION",
        newStatus: "CANCELLED",
        changedBy: userId,
        note: "Khách hàng hủy đơn hàng.",
      },
    });
  });
}

// ---------------------------------------------------------------------------
// T09 — Quản trị đơn hàng, thanh toán & khách hàng (UC21–UC23)
// ---------------------------------------------------------------------------

const CUSTOMER_FIELDS = { id: true, fullName: true, email: true, phone: true } satisfies Prisma.UserSelect;

const ORDER_ADMIN_LIST_INCLUDE = {
  items: { select: { productName: true, productImage: true, quantity: true }, orderBy: { id: "asc" } },
  user: { select: CUSTOMER_FIELDS },
  payment: { select: { status: true } },
} satisfies Prisma.OrderInclude;

export type OrderAdminListRecord = Prisma.OrderGetPayload<{ include: typeof ORDER_ADMIN_LIST_INCLUDE }>;

const ORDER_ADMIN_DETAIL_INCLUDE = {
  items: { orderBy: { id: "asc" } },
  user: { select: CUSTOMER_FIELDS },
  payment: {
    include: {
      histories: { orderBy: { createdAt: "asc" }, include: { editor: { select: { fullName: true } } } },
      confirmer: { select: { fullName: true } },
    },
  },
  statusHistory: {
    orderBy: { createdAt: "asc" },
    include: { editor: { select: { fullName: true } } },
  },
} satisfies Prisma.OrderInclude;

export type OrderAdminDetailRecord = Prisma.OrderGetPayload<{ include: typeof ORDER_ADMIN_DETAIL_INCLUDE }>;

export type ListOrdersAdminParams = {
  keyword?: string;
  status?: OrderStatus;
  paymentMethod?: PaymentMethod;
  /** Giới hạn theo một khách hàng (dùng cho trang chi tiết khách hàng). */
  userId?: string;
  page: number;
  pageSize: number;
};

/** T09.1 — Danh sách toàn bộ đơn hàng cho ADMIN (tìm mã đơn/người nhận, lọc trạng thái & phương thức). */
export async function listOrdersAdmin(
  params: ListOrdersAdminParams,
): Promise<{ items: OrderAdminListRecord[]; total: number }> {
  const where: Prisma.OrderWhereInput = {
    ...(params.userId ? { userId: params.userId } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.paymentMethod ? { paymentMethod: params.paymentMethod } : {}),
    ...(params.keyword
      ? {
          OR: [
            { orderCode: { contains: params.keyword } },
            { recipientName: { contains: params.keyword } },
            { recipientPhone: { contains: params.keyword } },
          ],
        }
      : {}),
  };
  const skip = (params.page - 1) * params.pageSize;

  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: params.pageSize,
      include: ORDER_ADMIN_LIST_INCLUDE,
    }),
    prisma.order.count({ where }),
  ]);

  return { items, total };
}

/** T09.1 — Chi tiết đơn hàng đầy đủ cho ADMIN (khách hàng, thanh toán + lịch sử, lịch sử trạng thái). */
export function findOrderAdminDetailById(orderId: string): Promise<OrderAdminDetailRecord | null> {
  return prisma.order.findUnique({ where: { id: orderId }, include: ORDER_ADMIN_DETAIL_INCLUDE });
}

export type OrderTransitionInput = {
  orderId: string;
  /** Trạng thái hiện tại đã được Service kiểm tra trước khi gọi (dùng làm điều kiện cập nhật). */
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  adminId: string;
  note: string | null;
  changedAt: Date;
};

/**
 * T09.1 — Chuyển trạng thái đơn theo quy trình, ghi `order_status_histories`.
 * Điều kiện `status = fromStatus` trong `updateMany` chống ghi đè khi trạng thái đã đổi.
 */
export async function transitionOrderStatusTransaction(input: OrderTransitionInput): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: input.orderId, status: input.fromStatus },
      data: {
        status: input.toStatus,
        ...(input.toStatus === "CONFIRMED" ? { confirmedAt: input.changedAt } : {}),
        ...(input.toStatus === "DELIVERED" ? { deliveredAt: input.changedAt } : {}),
      },
    });
    if (updated.count === 0) {
      throw new OrderStateError("Đơn hàng đã thay đổi trạng thái. Vui lòng tải lại trang.");
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId: input.orderId,
        oldStatus: input.fromStatus,
        newStatus: input.toStatus,
        changedBy: input.adminId,
        note: input.note,
      },
    });
  });
}

/**
 * T09.1 — ADMIN hủy đơn: hoàn tồn kho (khi chưa giao), ghi `inventory_histories` (`CANCEL`)
 * và `order_status_histories`.
 */
export async function cancelOrderByAdminTransaction(
  orderId: string,
  fromStatus: OrderStatus,
  adminId: string,
  cancelledAt: Date,
  note: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        orderCode: true,
        items: { select: { productId: true, quantity: true } },
      },
    });
    if (!order) {
      throw new OrderStateError("Không tìm thấy đơn hàng.");
    }

    const updated = await tx.order.updateMany({
      where: { id: orderId, status: fromStatus },
      data: { status: "CANCELLED", cancelledAt },
    });
    if (updated.count === 0) {
      throw new OrderStateError("Đơn hàng đã thay đổi trạng thái. Vui lòng tải lại trang.");
    }

    for (const item of order.items) {
      if (!item.productId) continue;
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { stockQuantity: true },
      });
      if (!product) continue;

      const quantityBefore = product.stockQuantity;
      await tx.product.update({
        where: { id: item.productId },
        data: { stockQuantity: { increment: item.quantity } },
      });
      await tx.inventoryHistory.create({
        data: {
          productId: item.productId,
          orderId,
          changeType: "CANCEL",
          quantityBefore,
          quantityChange: item.quantity,
          quantityAfter: quantityBefore + item.quantity,
          note: `Hoàn kho do hủy đơn ${order.orderCode}`,
          changedBy: adminId,
        },
      });
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        oldStatus: fromStatus,
        newStatus: "CANCELLED",
        changedBy: adminId,
        note,
      },
    });
  });
}

/** Tổng tiền khách đã thanh toán (chỉ tính khoản `PAID`) — dùng cho trang chi tiết khách hàng. */
export async function sumPaidAmountForUser(userId: string): Promise<bigint> {
  const result = await prisma.payment.aggregate({
    where: { status: "PAID", order: { userId } },
    _sum: { amount: true },
  });
  return result._sum.amount ?? BigInt(0);
}

const PAYMENT_ADMIN_INCLUDE = {
  order: {
    select: {
      id: true,
      orderCode: true,
      status: true,
      user: { select: { fullName: true } },
    },
  },
} satisfies Prisma.PaymentInclude;

export type PaymentAdminRecord = Prisma.PaymentGetPayload<{ include: typeof PAYMENT_ADMIN_INCLUDE }>;

export type ListPaymentsAdminParams = {
  keyword?: string;
  paymentMethod?: PaymentMethod;
  status?: PaymentStatus;
  page: number;
  pageSize: number;
};

/** T09.2 — Danh sách thanh toán cho ADMIN (lọc phương thức & trạng thái, tìm theo mã đơn/nội dung). */
export async function listPaymentsAdmin(
  params: ListPaymentsAdminParams,
): Promise<{ items: PaymentAdminRecord[]; total: number }> {
  const where: Prisma.PaymentWhereInput = {
    ...(params.paymentMethod ? { paymentMethod: params.paymentMethod } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.keyword
      ? {
          OR: [
            { transferContent: { contains: params.keyword } },
            { order: { orderCode: { contains: params.keyword } } },
          ],
        }
      : {}),
  };
  const skip = (params.page - 1) * params.pageSize;

  const [items, total] = await prisma.$transaction([
    prisma.payment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: params.pageSize,
      include: PAYMENT_ADMIN_INCLUDE,
    }),
    prisma.payment.count({ where }),
  ]);

  return { items, total };
}

export type RecordPaymentInput = {
  orderId: string;
  adminId: string;
  newStatus: PaymentStatus;
  action: string;
  note: string | null;
  bankReference?: string | null;
  paidAt?: Date | null;
  /** Khi xác nhận đã nhận tiền ⇒ tự chuyển đơn từ `PENDING_CONFIRMATION` sang `CONFIRMED`. */
  confirmOrder?: boolean;
};

export type RecordPaymentResult = {
  orderCode: string;
  paymentId: string;
  oldStatus: PaymentStatus;
  newStatus: PaymentStatus;
  orderConfirmed: boolean;
};

/**
 * T09.2 — Ghi nhận kết quả xác nhận thanh toán trong một giao dịch:
 * cập nhật `payments` + `payment_histories`, và (tùy chọn) xác nhận đơn hàng.
 */
export async function recordPaymentTransaction(input: RecordPaymentInput): Promise<RecordPaymentResult> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: input.orderId },
      select: {
        id: true,
        orderCode: true,
        status: true,
        payment: { select: { id: true, status: true, amount: true } },
      },
    });
    if (!order) {
      throw new OrderStateError("Không tìm thấy đơn hàng.");
    }
    if (!order.payment) {
      throw new OrderStateError("Đơn hàng chưa có thông tin thanh toán.");
    }

    const oldStatus = order.payment.status;
    const paidAt = input.paidAt ?? new Date();

    await tx.payment.update({
      where: { id: order.payment.id },
      data: {
        status: input.newStatus,
        confirmedBy: input.adminId,
        ...(input.newStatus === "PAID" ? { paidAt } : {}),
        ...(input.bankReference !== undefined ? { bankReference: input.bankReference } : {}),
        ...(input.note !== undefined ? { note: input.note } : {}),
      },
    });

    await tx.paymentHistory.create({
      data: {
        paymentId: order.payment.id,
        oldStatus,
        newStatus: input.newStatus,
        action: input.action,
        amount: order.payment.amount,
        bankReference: input.bankReference ?? null,
        note: input.note,
        changedBy: input.adminId,
      },
    });

    let orderConfirmed = false;
    if (input.confirmOrder && order.status === "PENDING_CONFIRMATION") {
      await tx.order.update({
        where: { id: order.id },
        data: { status: "CONFIRMED", confirmedAt: paidAt },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          oldStatus: "PENDING_CONFIRMATION",
          newStatus: "CONFIRMED",
          changedBy: input.adminId,
          note: "Xác nhận đã nhận thanh toán.",
        },
      });
      orderConfirmed = true;
    }

    return {
      orderCode: order.orderCode,
      paymentId: order.payment.id,
      oldStatus,
      newStatus: input.newStatus,
      orderConfirmed,
    };
  });
}
