import { confirmQrPaymentController } from "@/controllers/admin-payment.controller";
import { handleController } from "@/lib/controller";

/** POST /api/admin/orders/[id]/payment/confirm — T09.2: xác nhận thanh toán QR. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => confirmQrPaymentController(request, id));
}
