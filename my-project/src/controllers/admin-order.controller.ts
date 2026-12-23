import type { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, searchParamsToObject, validate } from "@/lib/validation";
import {
  cancelOrderByAdmin,
  getAdminOrderDetail,
  listAdminOrders,
  updateOrderStatus,
} from "@/services/admin-order.service";
import {
  adminOrderListQuerySchema,
  orderCancelSchema,
  orderStatusUpdateSchema,
} from "@/validators/admin-order.schema";
import { orderIdParamSchema } from "@/validators/order.schema";

/**
 * Tầng Controller quản trị đơn hàng (T09.1 — UC21).
 * Mọi thao tác bắt buộc qua `requireAdmin()` (BR-15); trạng thái đích validate bằng Zod rồi
 * kiểm tra lại ở Service theo quy trình mục 5.1.
 */

function readOrderId(id: string): string {
  const result = validate(orderIdParamSchema, { id });
  if (!result.success) {
    throw new ServiceError("Mã đơn hàng không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

/** GET /api/admin/orders — danh sách toàn bộ đơn hàng (tìm kiếm/lọc/phân trang). */
export async function listAdminOrdersController(request: Request): Promise<NextResponse> {
  await requireAdmin();
  const result = validate(
    adminOrderListQuerySchema,
    searchParamsToObject(new URL(request.url).searchParams),
  );
  if (!result.success) {
    throw new ServiceError("Tham số tìm kiếm không hợp lệ.", 422, result.fields);
  }
  return ok(await listAdminOrders(result.data));
}

/** GET /api/admin/orders/[id] — chi tiết đơn hàng. */
export async function getAdminOrderDetailController(rawId: string): Promise<NextResponse> {
  await requireAdmin();
  return ok(await getAdminOrderDetail(readOrderId(rawId)));
}

/** PATCH /api/admin/orders/[id]/status — chuyển trạng thái theo quy trình. */
export async function updateOrderStatusController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readOrderId(rawId);
  const result = validate(orderStatusUpdateSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Trạng thái đơn hàng không hợp lệ.", 422, result.fields);
  }
  return ok(await updateOrderStatus(admin.id, id, result.data));
}

/** POST /api/admin/orders/[id]/cancel — hủy đơn (hoàn tồn kho). */
export async function cancelOrderByAdminController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readOrderId(rawId);
  const result = validate(orderCancelSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Dữ liệu hủy đơn không hợp lệ.", 422, result.fields);
  }
  return ok(await cancelOrderByAdmin(admin.id, id, result.data));
}
