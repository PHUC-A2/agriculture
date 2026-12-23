import { uploadAboutImageController } from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** POST /api/admin/about/images — T11.5: upload ảnh chèn trong nội dung trình soạn thảo. */
export async function POST(request: Request) {
  return handleController(() => uploadAboutImageController(request));
}
