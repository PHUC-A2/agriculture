import { io } from "next/cache";
import type { PaymentStatus } from "@/generated/prisma/client";
import { type OrderStatusCode } from "@/constants/statuses";
import { ServiceError } from "@/lib/service-error";
import type {
  AdminOrderDetailDto,
  AdminPaymentListItemDto,
} from "@/models/admin.model";
import type { Paginated } from "@/types";
import {
  OrderStateError,
  findOrderAdminDetailById,
  listPaymentsAdmin,
  recordPaymentTransaction,
  type PaymentAdminRecord,
} from "@/repositories/order.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import { toOrderDetailDto } from "@/services/admin-order.service";
import type {
  AdminPaymentListQueryInput,
  PaymentConfirmInput,
  PaymentUpdateInput,
} from "@/validators/admin-order.schema";

/**
 * Service nghiệp vụ quản lý & xác nhận thanh toán (T09.2 — UC22).
 *
 * Quy tắc:
 * - Chỉ ADMIN xác nhận (BR-09, BR-10, BR-15); đối chiếu đúng số tiền trước khi xác nhận.
 * - Đơn đã `PAID` không cho xác nhận lại.
 * - Mọi thao tác ghi `payment_histories` + `system_logs`; không tự chuyển `PAID` vì đơn `DELIVERED`.
 */

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  REFUNDED: "Đã hoàn tiền",
};

function toPaymentListItemDto(payment: PaymentAdminRecord): AdminPaymentListItemDto {
  return {
    id: payment.id,
    orderId: payment.order.id,
    orderCode: payment.order.orderCode,
    orderStatus: payment.order.status as OrderStatusCode,
    customerName: payment.order.user?.fullName ?? null,
    paymentMethod: payment.paymentMethod,
    amount: Number(payment.amount),
    status: payment.status,
    transferContent: payment.transferContent,
    bankReference: payment.bankReference,
    paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
    createdAt: payment.createdAt.toISOString(),
  };
}

/** Đọc đơn hàng (kèm thanh toán) cho thao tác xác nhận; ném 404 khi không tồn tại. */
async function requireOrderWithPayment(orderId: string) {
  const order = await findOrderAdminDetailById(orderId);
  if (!order) {
    throw new ServiceError("Không tìm thấy đơn hàng.", 404);
  }
  if (!order.payment) {
    throw new ServiceError("Đơn hàng chưa có thông tin thanh toán.", 404);
  }
  return { order, payment: order.payment };
}

function mapPaymentError(error: unknown): never {
  if (error instanceof OrderStateError) {
    throw new ServiceError(error.message, 409);
  }
  throw error;
}

/** T09.2 — Danh sách thanh toán (lọc phương thức/trạng thái, tìm theo mã đơn/nội dung). */
export async function listAdminPayments(
  query: AdminPaymentListQueryInput,
): Promise<Paginated<AdminPaymentListItemDto>> {
  await io();
  const { items, total } = await listPaymentsAdmin({
    keyword: query.keyword,
    paymentMethod: query.paymentMethod,
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });

  return {
    items: items.map(toPaymentListItemDto),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

/** T09.2 — Xác nhận thanh toán QR: đối chiếu số tiền, chặn PAID 2 lần. */
export async function confirmQrPayment(
  adminId: string,
  orderId: string,
  input: PaymentConfirmInput,
): Promise<AdminOrderDetailDto> {
  await io();
  const { order, payment } = await requireOrderWithPayment(orderId);

  if (payment.paymentMethod !== "QR") {
    throw new ServiceError(
      "Đơn hàng không sử dụng phương thức chuyển khoản QR. Vui lòng xác nhận qua chức năng thanh toán COD.",
      409,
    );
  }
  if (payment.status === "PAID") {
    throw new ServiceError("Đơn hàng đã được xác nhận thanh toán trước đó.", 409);
  }
  if (input.received && input.amount !== undefined && BigInt(input.amount) !== payment.amount) {
    throw new ServiceError("Số tiền xác nhận không khớp với số tiền của đơn hàng.", 409);
  }

  const newStatus: PaymentStatus = input.received ? "PAID" : "PENDING";
  const action = input.received ? "CONFIRM_PAID" : "CONFIRM_NOT_RECEIVED";
  const note = input.received
    ? (input.note ?? "Quản trị viên xác nhận đã nhận đủ tiền chuyển khoản.")
    : (input.note ?? "Quản trị viên xác nhận chưa nhận được tiền chuyển khoản.");

  try {
    await recordPaymentTransaction({
      orderId,
      adminId,
      newStatus,
      action,
      note,
      bankReference: input.bankReference ?? null,
      confirmOrder: input.received,
    });
  } catch (error) {
    mapPaymentError(error);
  }

  await createSystemLog({
    userId: adminId,
    action: input.received ? "CONFIRM_PAYMENT" : "REJECT_PAYMENT",
    entityType: "payment",
    entityId: payment.id,
    description: input.received
      ? `Xác nhận đã nhận thanh toán cho đơn ${order.orderCode}.`
      : `Ghi nhận chưa nhận được thanh toán cho đơn ${order.orderCode}.`,
  });

  const updated = await findOrderAdminDetailById(orderId);
  if (!updated) {
    throw new ServiceError("Không tìm thấy đơn hàng.", 404);
  }
  return toOrderDetailDto(updated);
}

/** T09.2 — Cập nhật trạng thái thanh toán (xác nhận thu tiền COD / đánh dấu thất bại, hoàn tiền). */
export async function updatePayment(
  adminId: string,
  orderId: string,
  input: PaymentUpdateInput,
): Promise<AdminOrderDetailDto> {
  await io();
  const { order, payment } = await requireOrderWithPayment(orderId);

  if (payment.status === "PAID" && input.status === "PAID") {
    throw new ServiceError("Đơn hàng đã được xác nhận thanh toán trước đó.", 409);
  }

  const action =
    input.status === "PAID"
      ? "CONFIRM_PAID"
      : input.status === "REFUNDED"
        ? "MARK_REFUNDED"
        : "MARK_FAILED";

  const note =
    input.note ??
    (input.status === "PAID"
      ? "Quản trị viên xác nhận đã thu tiền."
      : `Đánh dấu thanh toán "${PAYMENT_STATUS_LABELS[input.status]}".`);

  try {
    await recordPaymentTransaction({
      orderId,
      adminId,
      newStatus: input.status,
      action,
      note,
      bankReference: input.bankReference ?? null,
      confirmOrder: input.status === "PAID",
    });
  } catch (error) {
    mapPaymentError(error);
  }

  await createSystemLog({
    userId: adminId,
    action: input.status === "PAID" ? "CONFIRM_COD_PAYMENT" : "UPDATE_PAYMENT_STATUS",
    entityType: "payment",
    entityId: payment.id,
    description: `Cập nhật thanh toán đơn ${order.orderCode} sang "${PAYMENT_STATUS_LABELS[input.status]}".`,
  });

  const updated = await findOrderAdminDetailById(orderId);
  if (!updated) {
    throw new ServiceError("Không tìm thấy đơn hàng.", 404);
  }
  return toOrderDetailDto(updated);
}
