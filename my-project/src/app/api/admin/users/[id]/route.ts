import { getAdminCustomerDetailController } from "@/controllers/admin-customer.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/users/[id] — T09.3: chi tiết khách hàng + thống kê & đơn gần đây. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => getAdminCustomerDetailController(id));
}
