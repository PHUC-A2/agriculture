import { handleController } from "@/lib/controller";
import { productDetailController } from "@/controllers/catalog.controller";

/** GET /api/public/products/[slug] — UC10: chi tiết sản phẩm đang kinh doanh. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return handleController(() => productDetailController(slug));
}
