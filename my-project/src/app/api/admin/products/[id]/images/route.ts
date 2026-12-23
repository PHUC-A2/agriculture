import {
  addAdminProductImagesController,
  reorderAdminProductImagesController,
} from "@/controllers/admin-product.controller";
import { handleController } from "@/lib/controller";

/** POST /api/admin/products/[id]/images — T08.3: thêm ảnh cho sản phẩm. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => addAdminProductImagesController(request, id));
}

/** PATCH /api/admin/products/[id]/images — T08.3: sắp xếp lại thứ tự ảnh. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => reorderAdminProductImagesController(request, id));
}
