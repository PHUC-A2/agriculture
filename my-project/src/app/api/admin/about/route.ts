import {
  createAdminAboutController,
  listAdminAboutController,
} from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/about — T11: danh sách bài viết Giới thiệu (tìm kiếm + phân trang). */
export async function GET(request: Request) {
  return handleController(() => listAdminAboutController(request));
}

/** POST /api/admin/about — T11: tạo bài viết Giới thiệu mới (nháp hoặc xuất bản). */
export async function POST(request: Request) {
  return handleController(() => createAdminAboutController(request));
}
