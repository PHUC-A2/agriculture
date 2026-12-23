import {
  deleteAdminAboutController,
  getAdminAboutController,
  updateAdminAboutController,
} from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/about/[id] — T11: chi tiết một bài viết để chỉnh sửa (kể cả bản nháp). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => getAdminAboutController(id));
}

/** PUT /api/admin/about/[id] — T11: cập nhật bài viết Giới thiệu. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updateAdminAboutController(request, id));
}

/** DELETE /api/admin/about/[id] — T11: xóa bài viết Giới thiệu. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => deleteAdminAboutController(id));
}
