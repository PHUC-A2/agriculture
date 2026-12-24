import {
  deleteAdminCustomerController,
  getAdminCustomerDetailController,
  updateAdminCustomerController,
} from "@/controllers/admin-customer.controller";
import { handleController } from "@/lib/controller";

/**
 * T09.3 — Thao tác trên một khách hàng (chỉ role USER).
 * - GET: chi tiết khách hàng + thống kê & đơn gần đây.
 * - PATCH: sửa hồ sơ (họ tên, email, SĐT).
 * - DELETE: xóa hẳn tài khoản (chặn nếu đã có đơn hàng).
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => getAdminCustomerDetailController(id));
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updateAdminCustomerController(request, id));
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => deleteAdminCustomerController(id));
}
