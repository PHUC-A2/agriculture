import { publishAboutController } from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** POST /api/admin/about/publish — T11.2: xuất bản trang Giới thiệu. */
export async function POST() {
  return handleController(() => publishAboutController());
}
