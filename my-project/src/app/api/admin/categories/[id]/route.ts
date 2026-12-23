import {
  deleteAdminCategoryController,
  updateAdminCategoryController,
} from "@/controllers/admin-category.controller";
import { handleController } from "@/lib/controller";

/** PATCH /api/admin/categories/[id] — T08.2: cập nhật danh mục. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updateAdminCategoryController(request, id));
}

/** DELETE /api/admin/categories/[id] — T08.2: xóa/ẩn danh mục. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => deleteAdminCategoryController(id));
}
