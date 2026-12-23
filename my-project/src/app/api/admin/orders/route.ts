import { listAdminOrdersController } from "@/controllers/admin-order.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/orders — T09.1: danh sách toàn bộ đơn hàng (tìm/lọc/phân trang). */
export async function GET(request: Request) {
  return handleController(() => listAdminOrdersController(request));
}
