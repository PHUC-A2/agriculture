import {
  createAdminProductController,
  listAdminProductsController,
} from "@/controllers/admin-product.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/products — T08.3: danh sách sản phẩm (tìm kiếm/lọc/phân trang). */
export async function GET(request: Request) {
  return handleController(() => listAdminProductsController(request));
}

/** POST /api/admin/products — T08.3: tạo sản phẩm mới. */
export async function POST(request: Request) {
  return handleController(() => createAdminProductController(request));
}
