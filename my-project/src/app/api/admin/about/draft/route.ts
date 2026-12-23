import { draftAboutController } from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** POST /api/admin/about/draft — T11.2: lưu bản nháp trang Giới thiệu. */
export async function POST() {
  return handleController(() => draftAboutController());
}
