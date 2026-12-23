import { updateCustomerStatusController } from "@/controllers/admin-customer.controller";
import { handleController } from "@/lib/controller";

/** PATCH /api/admin/users/[id]/status — T09.3: khóa/mở khóa tài khoản khách hàng. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updateCustomerStatusController(request, id));
}
