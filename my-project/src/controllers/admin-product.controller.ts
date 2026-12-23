import type { NextResponse } from "next/server";
import { created, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { readFileField, readFileFields, readFormField, type UploadFileInput } from "@/lib/form-data";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, searchParamsToObject, validate } from "@/lib/validation";
import {
  addAdminProductImages,
  createAdminProduct,
  deleteAdminProduct,
  deleteAdminProductImage,
  getAdminProduct,
  listAdminProducts,
  reorderAdminProductImages,
  updateAdminProduct,
  type AdminProductFiles,
} from "@/services/admin-product.service";
import {
  productIdParamSchema,
  productImageReorderSchema,
  productInputSchema,
  productListQuerySchema,
} from "@/validators/product.schema";

/**
 * Tầng Controller cho quản lý sản phẩm (T08.3 — UC20).
 * Hỗ trợ cả JSON lẫn multipart/form-data (kèm ảnh đại diện/bộ ảnh).
 */

const PRODUCT_FORM_FIELDS = [
  "name",
  "slug",
  "categoryId",
  "shortDescription",
  "description",
  "price",
  "unit",
  "stockQuantity",
  "origin",
  "specifications",
  "thumbnailUrl",
  "isFeatured",
  "status",
] as const;

async function readProductPayload(
  request: Request,
): Promise<{ body: unknown; files: AdminProductFiles }> {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const body: Record<string, string> = {};
    for (const field of PRODUCT_FORM_FIELDS) {
      const value = readFormField(formData, field);
      if (value !== undefined) body[field] = value;
    }
    const thumbnail = await readFileField(formData, "thumbnail");
    const gallery = await readFileFields(formData, "gallery");
    return { body, files: { thumbnail, gallery: gallery.length > 0 ? gallery : undefined } };
  }

  return { body: await readJsonBody(request), files: {} };
}

function readProductId(id: string): string {
  const result = validate(productIdParamSchema, { id });
  if (!result.success) {
    throw new ServiceError("Mã sản phẩm không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

function readProductInput(body: unknown) {
  const result = validate(productInputSchema, body);
  if (!result.success) {
    throw new ServiceError("Thông tin sản phẩm không hợp lệ.", 422, result.fields);
  }
  return result.data;
}

/** GET /api/admin/products — danh sách sản phẩm (tìm kiếm/lọc/phân trang). */
export async function listAdminProductsController(request: Request): Promise<NextResponse> {
  await requireAdmin();
  const result = validate(productListQuerySchema, searchParamsToObject(new URL(request.url).searchParams));
  if (!result.success) {
    throw new ServiceError("Tham số tìm kiếm không hợp lệ.", 422, result.fields);
  }
  return ok(await listAdminProducts(result.data));
}

/** GET /api/admin/products/[id] — chi tiết sản phẩm. */
export async function getAdminProductController(rawId: string): Promise<NextResponse> {
  await requireAdmin();
  return ok(await getAdminProduct(readProductId(rawId)));
}

/** POST /api/admin/products — tạo sản phẩm. */
export async function createAdminProductController(request: Request): Promise<NextResponse> {
  const admin = await requireAdmin();
  const { body, files } = await readProductPayload(request);
  return created(await createAdminProduct(admin.id, readProductInput(body), files));
}

/** PATCH /api/admin/products/[id] — cập nhật sản phẩm. */
export async function updateAdminProductController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readProductId(rawId);
  const { body, files } = await readProductPayload(request);
  return ok(await updateAdminProduct(admin.id, id, readProductInput(body), files));
}

/** DELETE /api/admin/products/[id] — xóa/ngừng kinh doanh sản phẩm. */
export async function deleteAdminProductController(rawId: string): Promise<NextResponse> {
  const admin = await requireAdmin();
  return ok(await deleteAdminProduct(admin.id, readProductId(rawId)));
}

/** POST /api/admin/products/[id]/images — thêm ảnh cho sản phẩm. */
export async function addAdminProductImagesController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readProductId(rawId);
  const formData = await request.formData();
  const images: UploadFileInput[] = await readFileFields(formData, "images");
  return ok(await addAdminProductImages(admin.id, id, images));
}

/** DELETE /api/admin/products/[id]/images/[imageId] — xóa một ảnh. */
export async function deleteAdminProductImageController(
  rawId: string,
  imageId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readProductId(rawId);
  if (!imageId || imageId.length > 36) {
    throw new ServiceError("Mã ảnh không hợp lệ.", 422);
  }
  return ok(await deleteAdminProductImage(admin.id, id, imageId));
}

/** PATCH /api/admin/products/[id]/images — sắp xếp lại thứ tự ảnh. */
export async function reorderAdminProductImagesController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readProductId(rawId);
  const result = validate(productImageReorderSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Danh sách ảnh không hợp lệ.", 422, result.fields);
  }
  return ok(await reorderAdminProductImages(admin.id, id, result.data.imageIds));
}
