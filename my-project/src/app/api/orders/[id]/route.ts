import { handleController } from "@/lib/controller";
import { getOrderDetailController } from "@/controllers/order.controller";

/** GET /api/orders/[id] — T06.3: chi tiết đơn hàng (chỉ chủ đơn). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => getOrderDetailController(id));
}
