import {
  deleteAdminProductController,
  getAdminProductController,
  updateAdminProductController,
} from "@/controllers/admin-product.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/products/[id] — T08.3: chi tiết sản phẩm. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => getAdminProductController(id));
}

/** PATCH /api/admin/products/[id] — T08.3: cập nhật sản phẩm. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updateAdminProductController(request, id));
}

/** DELETE /api/admin/products/[id] — T08.3: xóa/ngừng kinh doanh sản phẩm. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => deleteAdminProductController(id));
}
