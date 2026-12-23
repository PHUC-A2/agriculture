import { handleController } from "@/lib/controller";
import { cancelOrderController } from "@/controllers/order.controller";

/** POST /api/orders/[id]/cancel — T06.3: hủy đơn (chỉ khi PENDING_CONFIRMATION), hoàn tồn kho. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => cancelOrderController(id));
}
