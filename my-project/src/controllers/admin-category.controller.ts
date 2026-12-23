import type { NextResponse } from "next/server";
import { created, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { readFileField, readFormField, type UploadFileInput } from "@/lib/form-data";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, searchParamsToObject, validate } from "@/lib/validation";
import {
  createAdminCategory,
  deleteAdminCategory,
  listAdminCategories,
  updateAdminCategory,
} from "@/services/admin-category.service";
import {
  categoryIdParamSchema,
  categoryInputSchema,
  categoryListQuerySchema,
} from "@/validators/category.schema";

/**
 * Tầng Controller cho quản lý danh mục (T08.2 — UC19).
 * Mọi endpoint đều yêu cầu quyền ADMIN; nghiệp vụ nằm ở Service.
 */

const CATEGORY_FORM_FIELDS = ["name", "slug", "description", "imageUrl", "isActive"] as const;

async function readCategoryPayload(
  request: Request,
): Promise<{ body: unknown; image?: UploadFileInput }> {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const body: Record<string, string> = {};
    for (const field of CATEGORY_FORM_FIELDS) {
      const value = readFormField(formData, field);
      if (value !== undefined) body[field] = value;
    }
    return { body, image: await readFileField(formData, "image") };
  }

  return { body: await readJsonBody(request) };
}

function readCategoryId(id: string): string {
  const result = validate(categoryIdParamSchema, { id });
  if (!result.success) {
    throw new ServiceError("Mã danh mục không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

function readCategoryInput(body: unknown) {
  const result = validate(categoryInputSchema, body);
  if (!result.success) {
    throw new ServiceError("Thông tin danh mục không hợp lệ.", 422, result.fields);
  }
  return result.data;
}

/** GET /api/admin/categories — danh sách danh mục + tìm kiếm. */
export async function listAdminCategoriesController(request: Request): Promise<NextResponse> {
  await requireAdmin();
  const result = validate(categoryListQuerySchema, searchParamsToObject(new URL(request.url).searchParams));
  if (!result.success) {
    throw new ServiceError("Tham số tìm kiếm không hợp lệ.", 422, result.fields);
  }
  return ok(await listAdminCategories(result.data));
}

/** POST /api/admin/categories — tạo danh mục. */
export async function createAdminCategoryController(request: Request): Promise<NextResponse> {
  const admin = await requireAdmin();
  const { body, image } = await readCategoryPayload(request);
  return created(await createAdminCategory(admin.id, readCategoryInput(body), image));
}

/** PATCH /api/admin/categories/[id] — cập nhật danh mục. */
export async function updateAdminCategoryController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readCategoryId(rawId);
  const { body, image } = await readCategoryPayload(request);
  return ok(await updateAdminCategory(admin.id, id, readCategoryInput(body), image));
}

/** DELETE /api/admin/categories/[id] — xóa/ẩn danh mục. */
export async function deleteAdminCategoryController(rawId: string): Promise<NextResponse> {
  const admin = await requireAdmin();
  return ok(await deleteAdminCategory(admin.id, readCategoryId(rawId)));
}
