import { getAdminDashboardController } from "@/controllers/admin-dashboard.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/dashboard — T08.1: số liệu tổng quan khu vực quản trị. */
export async function GET() {
  return handleController(() => getAdminDashboardController());
}
