import { getPublicAboutController } from "@/controllers/about.controller";
import { handleController } from "@/lib/controller";

/** GET /api/about/[slug] — T11: chi tiết một bài viết Giới thiệu cho khách. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return handleController(() => getPublicAboutController(slug));
}
