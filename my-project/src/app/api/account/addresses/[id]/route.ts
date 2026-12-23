import { handleController } from "@/lib/controller";
import { deleteAddressController, updateAddressController } from "@/controllers/address.controller";

/** PATCH /api/account/addresses/[id] — T05.3: cập nhật/đặt mặc định địa chỉ. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updateAddressController(request, id));
}

/** DELETE /api/account/addresses/[id] — T05.3: xóa địa chỉ. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => deleteAddressController(id));
}
