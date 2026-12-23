import type { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { ServiceError } from "@/lib/service-error";
import { searchParamsToObject, validate } from "@/lib/validation";
import {
  getCategoryDetail,
  getHomeData,
  getPublicProductDetail,
  getWebsiteSettings,
  listPublicCategories,
  listPublicProducts,
} from "@/services/catalog.service";
import { paginationQuerySchema, productListQuerySchema, slugParamSchema } from "@/validators/catalog.schema";

/**
 * Tầng Controller cho nhóm Public (T04 — UC07–UC10).
 * Chỉ đọc query/params, validate và gọi Service; nghiệp vụ nằm ở Service.
 */

function readSearchParams(request: Request): Record<string, string> {
  return searchParamsToObject(new URL(request.url).searchParams);
}

function readSlug(slug: string): string {
  const result = validate(slugParamSchema, { slug });
  if (!result.success) {
    throw new ServiceError("Mã tra cứu không hợp lệ.", 422, result.fields);
  }
  return result.data.slug;
}

/** GET /api/public/home — UC07. */
export async function homeController(): Promise<NextResponse> {
  return ok(await getHomeData());
}

/** GET /api/public/categories — UC09 (danh mục cho bộ lọc/điều hướng). */
export async function categoriesController(): Promise<NextResponse> {
  return ok({ categories: await listPublicCategories() });
}

/** GET /api/public/categories/[slug] — UC08. */
export async function categoryDetailController(request: Request, slug: string): Promise<NextResponse> {
  const result = validate(paginationQuerySchema, readSearchParams(request));
  if (!result.success) {
    throw new ServiceError("Tham số phân trang không hợp lệ.", 422, result.fields);
  }
  const detail = await getCategoryDetail(readSlug(slug), result.data.page, result.data.pageSize);
  return ok(detail);
}

/** GET /api/public/products — UC09 (tìm kiếm/lọc/sắp xếp/phân trang). */
export async function productsController(request: Request): Promise<NextResponse> {
  const result = validate(productListQuerySchema, readSearchParams(request));
  if (!result.success) {
    throw new ServiceError("Tham số tìm kiếm không hợp lệ.", 422, result.fields);
  }
  return ok(await listPublicProducts(result.data));
}

/** GET /api/public/products/[slug] — UC10. */
export async function productDetailController(slug: string): Promise<NextResponse> {
  return ok(await getPublicProductDetail(readSlug(slug)));
}

/** GET /api/public/settings — T04.4 (Header/Footer dùng chung). */
export async function settingsController(): Promise<NextResponse> {
  return ok(await getWebsiteSettings());
}
