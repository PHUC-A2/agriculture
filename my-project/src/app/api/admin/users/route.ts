import { listAdminCustomersController } from "@/controllers/admin-customer.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/users — T09.3: danh sách khách hàng (chỉ USER) + tìm kiếm/lọc/phân trang. */
export async function GET(request: Request) {
  return handleController(() => listAdminCustomersController(request));
}
