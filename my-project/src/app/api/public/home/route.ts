import { handleController } from "@/lib/controller";
import { homeController } from "@/controllers/catalog.controller";

/** GET /api/public/home — UC07: dữ liệu trang chủ (cấu hình, danh mục nổi bật, sản phẩm nổi bật/mới). */
export async function GET() {
  return handleController(() => homeController());
}
