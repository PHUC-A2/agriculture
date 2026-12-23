import { io } from "next/cache";
import type { OrderStatus } from "@/generated/prisma/client";
import { ORDER_STATUS_LABELS, type OrderStatusCode, type PaymentStatusCode } from "@/constants/statuses";
import { ServiceError } from "@/lib/service-error";
import type {
  AdminOrderCustomerDto,
  AdminOrderDetailDto,
  AdminOrderListItemDto,
  AdminOrderPaymentDto,
  AdminOrderStatusHistoryDto,
  AdminPaymentHistoryDto,
} from "@/models/admin.model";
import type { OrderItemDto } from "@/models/order.model";
import type { Paginated } from "@/types";
import {
  OrderStateError,
  cancelOrderByAdminTransaction,
  findOrderAdminDetailById,
  listOrdersAdmin,
  transitionOrderStatusTransaction,
  type OrderAdminDetailRecord,
  type OrderAdminListRecord,
} from "@/repositories/order.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import { decodeBankSnapshot } from "@/services/order.service";
import type { AdminOrderListQueryInput } from "@/validators/admin-order.schema";
import type { OrderCancelInput, OrderStatusUpdateInput } from "@/validators/admin-order.schema";

/**
 * Service nghiệp vụ quản trị đơn hàng (T09.1 — UC21).
 *
 * Quy tắc:
 * - Trạng thái đích LUÔN kiểm tra lại ở server theo quy trình chuyển trạng thái (mục 5.1);
 *   không tin enum gửi từ Frontend.
 * - Mỗi lần chuyển trạng thái ghi `order_status_histories`; hủy đơn hoàn tồn kho + `inventory_histories`.
 * - Hủy đơn/xác nhận đơn ghi `system_logs`.
 */

/**
 * Quy trình chuyển trạng thái hợp lệ (mục 5.1): đi thẳng theo chuỗi xử lý.
 * ADMIN hủy đơn dùng endpoint riêng (chỉ khi đơn chưa giao).
 */
const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_CONFIRMATION: ["CONFIRMED"],
  CONFIRMED: ["PROCESSING"],
  PROCESSING: ["SHIPPING"],
  SHIPPING: ["DELIVERED", "DELIVERY_FAILED"],
  DELIVERED: [],
  CANCELLED: [],
  DELIVERY_FAILED: [],
};

/** Trạng thái còn được phép hủy (hoàn tồn kho) — đơn chưa giao cho khách. */
const CANCELLABLE_STATUSES: OrderStatus[] = ["PENDING_CONFIRMATION", "CONFIRMED", "PROCESSING"];

function allowedTransitionsFor(status: OrderStatus): OrderStatusCode[] {
  return ORDER_TRANSITIONS[status] as OrderStatusCode[];
}

function toCustomerDto(
  user: { id: string; fullName: string; email: string; phone: string | null } | null,
): AdminOrderCustomerDto | null {
  if (!user) return null;
  return { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone };
}

function toStatusHistoryDto(
  entry: OrderAdminDetailRecord["statusHistory"][number],
): AdminOrderStatusHistoryDto {
  return {
    id: entry.id,
    oldStatus: entry.oldStatus,
    newStatus: entry.newStatus as OrderStatusCode,
    note: entry.note,
    changedByName: entry.editor?.fullName ?? null,
    createdAt: entry.createdAt.toISOString(),
  };
}

function toPaymentHistoryDto(
  entry: NonNullable<OrderAdminDetailRecord["payment"]>["histories"][number],
): AdminPaymentHistoryDto {
  return {
    id: entry.id,
    oldStatus: entry.oldStatus,
    newStatus: entry.newStatus as PaymentStatusCode,
    action: entry.action,
    amount: entry.amount === null ? null : Number(entry.amount),
    bankReference: entry.bankReference,
    note: entry.note,
    changedByName: entry.editor?.fullName ?? null,
    createdAt: entry.createdAt.toISOString(),
  };
}

function toAdminPaymentDto(
  payment: NonNullable<OrderAdminDetailRecord["payment"]>,
): AdminOrderPaymentDto {
  const snapshot = decodeBankSnapshot(payment.note);
  return {
    id: payment.id,
    paymentMethod: payment.paymentMethod,
    status: payment.status,
    amount: Number(payment.amount),
    transferContent: payment.transferContent,
    qrCodeUrl: payment.qrCodeUrl,
    bankReference: payment.bankReference,
    paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
    confirmedByName: payment.confirmer?.fullName ?? null,
    bankCode: snapshot?.bankCode ?? null,
    bankName: snapshot?.bankName ?? null,
    accountNumber: snapshot?.accountNumber ?? null,
    accountName: snapshot?.accountName ?? null,
    histories: payment.histories.map(toPaymentHistoryDto),
  };
}

function toOrderItemDto(item: OrderAdminDetailRecord["items"][number]): OrderItemDto {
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

function toOrderListItemDto(order: OrderAdminListRecord): AdminOrderListItemDto {
  const first = order.items[0];
  return {
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.payment?.status ?? null,
    totalAmount: Number(order.totalAmount),
    itemCount: order.items.length,
    totalQuantity: order.items.reduce((sum, item) => sum + item.quantity, 0),
    createdAt: order.createdAt.toISOString(),
    customer: toCustomerDto(order.user),
    firstItemName: first ? first.productName : null,
    firstItemImage: first ? first.productImage : null,
  };
}

export function toOrderDetailDto(order: OrderAdminDetailRecord): AdminOrderDetailDto {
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
    customer: toCustomerDto(order.user),
    items: order.items.map(toOrderItemDto),
    payment: order.payment ? toAdminPaymentDto(order.payment) : null,
    statusHistory: order.statusHistory.map(toStatusHistoryDto),
    allowedTransitions: allowedTransitionsFor(order.status),
    canCancel: CANCELLABLE_STATUSES.includes(order.status),
  };
}

/** Đọc chi tiết đơn hàng đầy đủ cho ADMIN (ném 404 nếu không tồn tại). */
async function requireOrderDetail(orderId: string): Promise<OrderAdminDetailRecord> {
  const order = await findOrderAdminDetailById(orderId);
  if (!order) {
    throw new ServiceError("Không tìm thấy đơn hàng.", 404);
  }
  return order;
}

/** T09.1 — Danh sách toàn bộ đơn hàng (tìm/lọc theo trạng thái & phương thức) + phân trang. */
export async function listAdminOrders(
  query: AdminOrderListQueryInput,
): Promise<Paginated<AdminOrderListItemDto>> {
  await io();
  const { items, total } = await listOrdersAdmin({
    keyword: query.keyword,
    status: query.status,
    paymentMethod: query.paymentMethod,
    page: query.page,
    pageSize: query.pageSize,
  });

  return {
    items: items.map(toOrderListItemDto),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

/** T09.1 — Chi tiết đơn hàng cho ADMIN kèm trạng thái được phép chuyển tới. */
export async function getAdminOrderDetail(orderId: string): Promise<AdminOrderDetailDto> {
  await io();
  return toOrderDetailDto(await requireOrderDetail(orderId));
}

/** T09.1 — Chuyển trạng thái đơn theo quy trình (kiểm tra hợp lệ ở server). */
export async function updateOrderStatus(
  adminId: string,
  orderId: string,
  input: OrderStatusUpdateInput,
): Promise<AdminOrderDetailDto> {
  await io();
  const order = await requireOrderDetail(orderId);

  const allowed = ORDER_TRANSITIONS[order.status];
  if (!allowed.includes(input.status)) {
    throw new ServiceError(
      `Không thể chuyển đơn từ "${ORDER_STATUS_LABELS[order.status]}" sang "${ORDER_STATUS_LABELS[input.status]}".`,
      409,
    );
  }

  try {
    await transitionOrderStatusTransaction({
      orderId,
      fromStatus: order.status,
      toStatus: input.status,
      adminId,
      note: input.note ?? null,
      changedAt: new Date(),
    });
  } catch (error) {
    if (error instanceof OrderStateError) {
      throw new ServiceError(error.message, 409);
    }
    throw error;
  }

  await createSystemLog({
    userId: adminId,
    action: "UPDATE_ORDER_STATUS",
    entityType: "order",
    entityId: orderId,
    description: `Chuyển đơn ${order.orderCode} sang "${ORDER_STATUS_LABELS[input.status]}".`,
  });

  return toOrderDetailDto(await requireOrderDetail(orderId));
}

/** T09.1 — ADMIN hủy đơn: hoàn tồn kho (khi chưa giao), ghi lịch sử + nhật ký. */
export async function cancelOrderByAdmin(
  adminId: string,
  orderId: string,
  input: OrderCancelInput,
): Promise<AdminOrderDetailDto> {
  await io();
  const order = await requireOrderDetail(orderId);

  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    throw new ServiceError(
      `Chỉ có thể hủy đơn hàng chưa giao. Đơn hiện ở trạng thái "${ORDER_STATUS_LABELS[order.status]}".`,
      409,
    );
  }

  try {
    await cancelOrderByAdminTransaction(
      orderId,
      order.status,
      adminId,
      new Date(),
      input.note ?? "Quản trị viên hủy đơn hàng.",
    );
  } catch (error) {
    if (error instanceof OrderStateError) {
      throw new ServiceError(error.message, 409);
    }
    throw error;
  }

  await createSystemLog({
    userId: adminId,
    action: "CANCEL_ORDER",
    entityType: "order",
    entityId: orderId,
    description: `Hủy đơn hàng ${order.orderCode}; đã hoàn tồn kho nếu đơn chưa giao.`,
  });

  return toOrderDetailDto(await requireOrderDetail(orderId));
}
