import { deleteAdminProductImageController } from "@/controllers/admin-product.controller";
import { handleController } from "@/lib/controller";

/** DELETE /api/admin/products/[id]/images/[imageId] — T08.3: xóa một ảnh sản phẩm. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> },
) {
  const { id, imageId } = await params;
  return handleController(() => deleteAdminProductImageController(id, imageId));
}
