import { handleController } from "@/lib/controller";
import { categoriesController } from "@/controllers/catalog.controller";

/** GET /api/public/categories — UC09: danh sách danh mục đang hoạt động. */
export async function GET() {
  return handleController(() => categoriesController());
}
