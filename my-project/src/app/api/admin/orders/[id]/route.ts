import { getAdminOrderDetailController } from "@/controllers/admin-order.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/orders/[id] — T09.1: chi tiết đơn hàng cho ADMIN. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => getAdminOrderDetailController(id));
}
