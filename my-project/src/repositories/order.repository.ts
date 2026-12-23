import type { OrderStatus, PaymentMethod, Prisma } from "@/generated/prisma/client";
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
