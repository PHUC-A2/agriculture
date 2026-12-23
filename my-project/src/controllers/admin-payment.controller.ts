import type { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, searchParamsToObject, validate } from "@/lib/validation";
import {
  confirmQrPayment,
  listAdminPayments,
  updatePayment,
} from "@/services/admin-payment.service";
import {
  adminPaymentListQuerySchema,
  paymentConfirmSchema,
  paymentUpdateSchema,
} from "@/validators/admin-order.schema";
import { orderIdParamSchema } from "@/validators/order.schema";

/**
 * Tầng Controller quản lý & xác nhận thanh toán (T09.2 — UC22).
 * Chỉ ADMIN xác nhận thanh toán (BR-09, BR-10, BR-15).
 */

function readOrderId(id: string): string {
  const result = validate(orderIdParamSchema, { id });
  if (!result.success) {
    throw new ServiceError("Mã đơn hàng không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

/** GET /api/admin/payments — danh sách thanh toán (lọc/tìm kiếm/phân trang). */
export async function listAdminPaymentsController(request: Request): Promise<NextResponse> {
  await requireAdmin();
  const result = validate(
    adminPaymentListQuerySchema,
    searchParamsToObject(new URL(request.url).searchParams),
  );
  if (!result.success) {
    throw new ServiceError("Tham số tìm kiếm không hợp lệ.", 422, result.fields);
  }
  return ok(await listAdminPayments(result.data));
}

/** POST /api/admin/orders/[id]/payment/confirm — xác nhận thanh toán QR. */
export async function confirmQrPaymentController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readOrderId(rawId);
  const result = validate(paymentConfirmSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Thông tin xác nhận thanh toán không hợp lệ.", 422, result.fields);
  }
  return ok(await confirmQrPayment(admin.id, id, result.data));
}

/** PATCH /api/admin/orders/[id]/payment — xác nhận thu tiền COD / cập nhật trạng thái thanh toán. */
export async function updatePaymentController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readOrderId(rawId);
  const result = validate(paymentUpdateSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Trạng thái thanh toán không hợp lệ.", 422, result.fields);
  }
  return ok(await updatePayment(admin.id, id, result.data));
}
