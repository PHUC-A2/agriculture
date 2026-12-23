import { updateOrderStatusController } from "@/controllers/admin-order.controller";
import { handleController } from "@/lib/controller";

/** PATCH /api/admin/orders/[id]/status — T09.1: chuyển trạng thái theo quy trình. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updateOrderStatusController(request, id));
}
