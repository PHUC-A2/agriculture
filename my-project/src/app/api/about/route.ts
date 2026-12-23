import { getPublicAboutController } from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** GET /api/about — T11.2: trang Giới thiệu công khai (chỉ nội dung đã xuất bản). */
export async function GET() {
  return handleController(() => getPublicAboutController());
}
