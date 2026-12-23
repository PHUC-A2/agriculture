import {
  getAdminAboutController,
  updateAdminAboutController,
} from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/about — T11.2: ADMIN đọc nội dung trang Giới thiệu (kể cả bản nháp). */
export async function GET() {
  return handleController(() => getAdminAboutController());
}

/** PUT /api/admin/about — T11.2: cập nhật nội dung (kèm upload ảnh đại diện). */
export async function PUT(request: Request) {
  return handleController(() => updateAdminAboutController(request));
}
