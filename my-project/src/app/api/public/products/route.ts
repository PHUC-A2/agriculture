import { handleController } from "@/lib/controller";
import { productsController } from "@/controllers/catalog.controller";

/** GET /api/public/products — UC09: tìm kiếm/lọc/sắp xếp/phân trang sản phẩm công khai. */
export async function GET(request: Request) {
  return handleController(() => productsController(request));
}
