import type { OrderStatusCode } from "@/constants/statuses";
import { TRANSFER_CONTENT_PREFIX, buildTransferContent, buildVietQrUrl } from "@/lib/qr-payment";
import { ServiceError } from "@/lib/service-error";
import type {
  OrderDetailDto,
  OrderItemDto,
  OrderPaymentDto,
  OrderPaymentSummaryDto,
  OrderStatusHistoryDto,
  OrderSummaryDto,
} from "@/models/order.model";
import type { Paginated } from "@/types";
import { findCartByUserId, listCartItems } from "@/repositories/cart.repository";
import {
  OrderStateError,
  OrderStockError,
  cancelOrderTransaction,
  countOrdersByCodePrefix,
  createOrderWithItems,
  findOrderDetailById,
  listOrdersByUser,
  type OrderDetailRecord,
  type OrderSummaryRecord,
  type OrderTransactionItem,
} from "@/repositories/order.repository";
import { findCurrentPaymentSetting } from "@/repositories/payment-setting.repository";
import { findUserById } from "@/repositories/user.repository";
import type { CreateOrderInput, OrderListQueryInput } from "@/validators/order.schema";

/**
 * Service nghiệp vụ đơn hàng (T05.4 + T06 — UC12–UC15).
 *
 * Nguyên tắc:
 * - Không nhận `totalAmount`/`userId`/`status` từ Frontend; giá và tồn kho đọc từ DB.
 * - Sinh mã đơn `NS YYYYMMDD xxxx` (duy nhất, không dùng làm khóa chính).
 * - Tạo đơn/hủy đơn trong Prisma Transaction (trừ/hoàn tồn kho + ghi lịch sử).
 * - COD: `payments.status = PENDING` (chưa thanh toán vì chưa nhận hàng) — không tự chuyển PAID.
 */

const ORDER_CODE_PREFIX = "NS";
const MAX_CODE_ATTEMPTS = 5;

type ItemRow = OrderDetailRecord["items"][number];
type StatusHistoryRow = OrderDetailRecord["statusHistory"][number];
type SummaryItemRow = OrderSummaryRecord["items"][number];
type PaymentRow = NonNullable<OrderDetailRecord["payment"]>;

type BankSnapshot = {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
};

function encodeBankSnapshot(snapshot: BankSnapshot): string {
  return JSON.stringify(snapshot);
}

export function decodeBankSnapshot(note: string | null): BankSnapshot | null {
  if (!note) return null;
  try {
    const parsed = JSON.parse(note) as Partial<BankSnapshot>;
    if (typeof parsed?.bankCode === "string") {
      return {
        bankCode: parsed.bankCode,
        bankName: parsed.bankName ?? "",
        accountNumber: parsed.accountNumber ?? "",
        accountName: parsed.accountName ?? "",
      };
    }
    return null;
  } catch {
    return null;
  }
}

function toOrderItemDto(item: ItemRow): OrderItemDto {
  return {
    id: item.id,
    productId: item.productId,
    productName: item.productName,
    productImage: item.productImage,
    unit: item.unit,
    unitPrice: Number(item.unitPrice),
    quantity: item.quantity,
    subtotal: Number(item.subtotal),
  };
}

function toStatusHistoryDto(entry: StatusHistoryRow): OrderStatusHistoryDto {
  return {
    id: entry.id,
    oldStatus: entry.oldStatus,
    newStatus: entry.newStatus as OrderStatusCode,
    note: entry.note,
    createdAt: entry.createdAt.toISOString(),
  };
}

/** Chuyển bản ghi thanh toán thành DTO kèm snapshot ngân hàng của đơn (nếu có). */
function toPaymentSummaryDto(payment: PaymentRow, snapshot: BankSnapshot | null): OrderPaymentSummaryDto {
  return {
    id: payment.id,
    paymentMethod: payment.paymentMethod,
    status: payment.status,
    amount: Number(payment.amount),
    transferContent: payment.transferContent,
    qrCodeUrl: payment.qrCodeUrl,
    paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
    bankCode: snapshot?.bankCode ?? null,
    bankName: snapshot?.bankName ?? null,
    accountNumber: snapshot?.accountNumber ?? null,
    accountName: snapshot?.accountName ?? null,
  };
}

export function toOrderSummaryDto(order: OrderSummaryRecord): OrderSummaryDto {
  const first: SummaryItemRow | undefined = order.items[0];
  return {
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    paymentMethod: order.paymentMethod,
    totalAmount: Number(order.totalAmount),
    itemCount: order.items.length,
    totalQuantity: order.items.reduce((sum, item) => sum + item.quantity, 0),
    createdAt: order.createdAt.toISOString(),
    firstItemName: first ? first.productName : null,
    firstItemImage: first ? first.productImage : null,
  };
}

function toOrderDetailDto(order: OrderDetailRecord): OrderDetailDto {
  return {
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    paymentMethod: order.paymentMethod,
    recipientName: order.recipientName,
    recipientPhone: order.recipientPhone,
    shippingAddress: order.shippingAddress,
    note: order.note,
    subtotal: Number(order.subtotal),
    shippingFee: Number(order.shippingFee),
    totalAmount: Number(order.totalAmount),
    createdAt: order.createdAt.toISOString(),
    confirmedAt: order.confirmedAt ? order.confirmedAt.toISOString() : null,
    deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
    cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
    canCancel: order.status === "PENDING_CONFIRMATION",
    items: order.items.map(toOrderItemDto),
    payment: order.payment
      ? toPaymentSummaryDto(order.payment, decodeBankSnapshot(order.payment.note))
      : null,
    statusHistory: order.statusHistory.map(toStatusHistoryDto),
  };
}

function buildDailyPrefix(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${ORDER_CODE_PREFIX}${year}${month}${day}`;
}

/** Sinh mã đơn dạng `NSYYYYMMDDxxxx` từ số đơn đã có trong ngày. */
async function generateOrderCode(offset: number): Promise<string> {
  const prefix = buildDailyPrefix(new Date());
  const count = await countOrdersByCodePrefix(prefix);
  return `${prefix}${String(count + 1 + offset).padStart(4, "0")}`;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}

/** T05.4 — Tạo đơn hàng từ giỏ hiện tại trong một giao dịch. */
export async function createOrder(userId: string, input: CreateOrderInput): Promise<OrderDetailDto> {
  const user = await findUserById(userId);
  if (!user) {
    throw new ServiceError("Không tìm thấy tài khoản.", 404);
  }
  if (user.status !== "ACTIVE") {
    throw new ServiceError("Tài khoản đã bị khóa, không thể đặt hàng.", 403);
  }
  if (!user.emailVerifiedAt) {
    throw new ServiceError("Vui lòng xác minh email trước khi đặt hàng.", 403);
  }

  const cart = await findCartByUserId(userId);
  const cartItems = cart ? await listCartItems(cart.id) : [];
  if (!cart || cartItems.length === 0) {
    throw new ServiceError("Giỏ hàng của bạn đang trống.", 400);
  }

  const items: OrderTransactionItem[] = [];
  let subtotal = BigInt(0);
  for (const cartItem of cartItems) {
    const product = cartItem.product;
    if (product.status !== "ACTIVE") {
      throw new ServiceError(
        `Sản phẩm "${product.name}" đã ngừng kinh doanh. Vui lòng xóa khỏi giỏ hàng.`,
        409,
      );
    }
    if (cartItem.quantity > product.stockQuantity) {
      throw new ServiceError(
        `Sản phẩm "${product.name}" chỉ còn ${product.stockQuantity} ${product.unit} trong kho.`,
        409,
      );
    }
    items.push({
      productId: product.id,
      productName: product.name,
      productImage: product.thumbnailUrl,
      unit: product.unit,
      unitPrice: product.price,
      quantity: cartItem.quantity,
    });
    subtotal += product.price * BigInt(cartItem.quantity);
  }

  const shippingFee = BigInt(0);
  const totalAmount = subtotal + shippingFee;

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const orderCode = await generateOrderCode(attempt);

    let setting = null;
    let transferPrefix = TRANSFER_CONTENT_PREFIX;
    if (input.paymentMethod === "QR") {
      setting = await findCurrentPaymentSetting();
      if (!setting || !setting.qrEnabled) {
        throw new ServiceError(
          "Hệ thống chưa cấu hình tài khoản nhận chuyển khoản. Vui lòng chọn thanh toán khi nhận hàng (COD).",
          409,
        );
      }
      transferPrefix = setting.transferPrefix || TRANSFER_CONTENT_PREFIX;
    }

    const transferContent = buildTransferContent(orderCode, transferPrefix);

    let qrCodeUrl: string | null = null;
    let paymentNote: string | null = null;
    if (setting) {
      qrCodeUrl = buildVietQrUrl({
        bankCode: setting.bankCode,
        accountNumber: setting.accountNumber,
        accountName: setting.accountName,
        amount: totalAmount,
        transferContent,
      });
      paymentNote = encodeBankSnapshot({
        bankCode: setting.bankCode,
        bankName: setting.bankName,
        accountNumber: setting.accountNumber,
        accountName: setting.accountName,
      });
    }

    try {
      const orderId = await createOrderWithItems({
        orderCode,
        userId,
        recipientName: input.recipientName,
        recipientPhone: input.recipientPhone,
        shippingAddress: input.shippingAddress,
        note: input.note ?? null,
        paymentMethod: input.paymentMethod,
        subtotal,
        shippingFee,
        totalAmount,
        items,
        transferContent,
        qrCodeUrl,
        paymentNote,
        cartId: cart.id,
      });
      const created = await findOrderDetailById(orderId);
      if (!created) {
        throw new ServiceError("Không thể tạo đơn hàng. Vui lòng thử lại.", 500);
      }
      return toOrderDetailDto(created);
    } catch (error) {
      if (error instanceof OrderStockError) {
        throw new ServiceError(`${error.message} Vui lòng kiểm tra lại giỏ hàng.`, 409);
      }
      if (isUniqueConstraintError(error) && attempt < MAX_CODE_ATTEMPTS - 1) {
        continue;
      }
      throw error;
    }
  }

  throw new ServiceError("Không thể sinh mã đơn hàng, vui lòng thử lại sau.", 500);
}

/** T06.3 — Danh sách đơn hàng của người dùng hiện tại (lọc trạng thái + phân trang). */
export async function listOrders(
  userId: string,
  query: OrderListQueryInput,
): Promise<Paginated<OrderSummaryDto>> {
  const { items, total } = await listOrdersByUser({
    userId,
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });

  return {
    items: items.map(toOrderSummaryDto),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

/** T06.3 — Chi tiết đơn hàng (chỉ chủ đơn — BR-13). */
export async function getOrderDetail(userId: string, orderId: string): Promise<OrderDetailDto> {
  const order = await findOrderDetailById(orderId);
  if (!order || order.userId !== userId) {
    throw new ServiceError("Không tìm thấy đơn hàng.", 404);
  }
  return toOrderDetailDto(order);
}

/** T06.1 — Thông tin thanh toán của đơn (QR/COD), chỉ chủ đơn xem được. */
export async function getOrderPayment(userId: string, orderId: string): Promise<OrderPaymentDto> {
  const order = await findOrderDetailById(orderId);
  if (!order || order.userId !== userId) {
    throw new ServiceError("Không tìm thấy đơn hàng.", 404);
  }
  if (!order.payment) {
    throw new ServiceError("Đơn hàng chưa có thông tin thanh toán.", 404);
  }
  return {
    ...toPaymentSummaryDto(order.payment, decodeBankSnapshot(order.payment.note)),
    orderId: order.id,
    orderCode: order.orderCode,
    orderStatus: order.status,
  };
}

/** T06.3 — Hủy đơn (chỉ khi `PENDING_CONFIRMATION`), hoàn tồn kho + ghi lịch sử. */
export async function cancelOrder(userId: string, orderId: string): Promise<OrderDetailDto> {
  const order = await findOrderDetailById(orderId);
  if (!order || order.userId !== userId) {
    throw new ServiceError("Không tìm thấy đơn hàng.", 404);
  }

  try {
    await cancelOrderTransaction(orderId, userId, new Date());
  } catch (error) {
    if (error instanceof OrderStateError) {
      throw new ServiceError(error.message, 409);
    }
    throw error;
  }

  const updated = await findOrderDetailById(orderId);
  if (!updated) {
    throw new ServiceError("Không tìm thấy đơn hàng.", 404);
  }
  return toOrderDetailDto(updated);
}
