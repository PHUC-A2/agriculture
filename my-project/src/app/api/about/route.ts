import { listPublicAboutController } from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** GET /api/about — T11: danh sách bài viết Giới thiệu đã xuất bản cho khách. */
export async function GET() {
  return handleController(() => listPublicAboutController());
}
