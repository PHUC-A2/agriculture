import { updatePaymentController } from "@/controllers/admin-payment.controller";
import { handleController } from "@/lib/controller";

/** PATCH /api/admin/orders/[id]/payment — T09.2: xác nhận thu tiền COD / cập nhật trạng thái thanh toán. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updatePaymentController(request, id));
}
