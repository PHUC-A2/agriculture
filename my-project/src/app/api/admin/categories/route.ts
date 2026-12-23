import {
  createAdminCategoryController,
  listAdminCategoriesController,
} from "@/controllers/admin-category.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/categories — T08.2: danh sách danh mục (tìm kiếm + phân trang). */
export async function GET(request: Request) {
  return handleController(() => listAdminCategoriesController(request));
}

/** POST /api/admin/categories — T08.2: tạo danh mục mới. */
export async function POST(request: Request) {
  return handleController(() => createAdminCategoryController(request));
}
