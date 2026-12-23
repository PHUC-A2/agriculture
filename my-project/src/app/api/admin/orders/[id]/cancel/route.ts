import { cancelOrderByAdminController } from "@/controllers/admin-order.controller";
import { handleController } from "@/lib/controller";

/** POST /api/admin/orders/[id]/cancel — T09.1: hủy đơn (hoàn tồn kho nếu chưa giao). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => cancelOrderByAdminController(request, id));
}
