import type { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, searchParamsToObject, validate } from "@/lib/validation";
import {
  deleteAdminCustomer,
  getAdminCustomerDetail,
  listAdminCustomers,
  updateAdminCustomer,
  updateCustomerStatus,
} from "@/services/admin-customer.service";
import {
  adminCustomerListQuerySchema,
  customerStatusUpdateSchema,
  customerUpdateSchema,
  userIdParamSchema,
} from "@/validators/admin-order.schema";

/**
 * Tầng Controller quản lý khách hàng (T09.3 — UC23).
 * Chỉ quản lý tài khoản USER; không thao tác trên ADMIN (BR-14, BR-15).
 */

function readUserId(id: string): string {
  const result = validate(userIdParamSchema, { id });
  if (!result.success) {
    throw new ServiceError("Mã khách hàng không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

/** GET /api/admin/users — danh sách khách hàng (chỉ USER) + tìm kiếm/lọc/phân trang. */
export async function listAdminCustomersController(request: Request): Promise<NextResponse> {
  await requireAdmin();
  const result = validate(
    adminCustomerListQuerySchema,
    searchParamsToObject(new URL(request.url).searchParams),
  );
  if (!result.success) {
    throw new ServiceError("Tham số tìm kiếm không hợp lệ.", 422, result.fields);
  }
  return ok(await listAdminCustomers(result.data));
}

/** GET /api/admin/users/[id] — chi tiết khách hàng + thống kê & đơn gần đây. */
export async function getAdminCustomerDetailController(rawId: string): Promise<NextResponse> {
  await requireAdmin();
  return ok(await getAdminCustomerDetail(readUserId(rawId)));
}

/** PATCH /api/admin/users/[id]/status — khóa/mở khóa tài khoản khách hàng. */
export async function updateCustomerStatusController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readUserId(rawId);
  const result = validate(customerStatusUpdateSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Trạng thái tài khoản không hợp lệ.", 422, result.fields);
  }
  return ok(await updateCustomerStatus(admin.id, id, result.data));
}

/** PATCH /api/admin/users/[id] — sửa hồ sơ khách hàng (họ tên, email, SĐT). */
export async function updateAdminCustomerController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readUserId(rawId);
  const result = validate(customerUpdateSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Thông tin khách hàng không hợp lệ.", 422, result.fields);
  }
  return ok(await updateAdminCustomer(admin.id, id, result.data));
}

/** DELETE /api/admin/users/[id] — xóa hẳn tài khoản khách hàng chưa có đơn hàng. */
export async function deleteAdminCustomerController(rawId: string): Promise<NextResponse> {
  const admin = await requireAdmin();
  return ok(await deleteAdminCustomer(admin.id, readUserId(rawId)));
}
