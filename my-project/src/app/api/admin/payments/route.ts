import { listAdminPaymentsController } from "@/controllers/admin-payment.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/payments — T09.2: danh sách thanh toán (lọc/tìm kiếm/phân trang). */
export async function GET(request: Request) {
  return handleController(() => listAdminPaymentsController(request));
}
