import { handleController } from "@/lib/controller";
import { categoryDetailController } from "@/controllers/catalog.controller";

/** GET /api/public/categories/[slug] — UC08: chi tiết danh mục + sản phẩm theo danh mục. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return handleController(() => categoryDetailController(request, slug));
}
