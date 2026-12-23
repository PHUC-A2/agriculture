import { handleController } from "@/lib/controller";
import { getOrderPaymentController } from "@/controllers/order.controller";

/** GET /api/orders/[id]/payment — T06.1: thông tin thanh toán QR/COD của đơn (chỉ chủ đơn). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => getOrderPaymentController(id));
}
