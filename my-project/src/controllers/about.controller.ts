import type { NextResponse } from "next/server";
import { created, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { readFileField, type UploadFileInput } from "@/lib/form-data";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, searchParamsToObject, validate } from "@/lib/validation";
import {
  createAdminAboutPage,
  deleteAdminAboutPage,
  getAdminAboutPageById,
  getPublicAboutPageBySlug,
  listAdminAboutPages,
  listPublicAboutPages,
  updateAdminAboutPage,
  uploadAboutContentImage,
} from "@/services/about.service";
import {
  aboutIdParamSchema,
  aboutInputSchema,
  aboutListQuerySchema,
  aboutSlugParamSchema,
  type AboutInput,
} from "@/validators/about.schema";

/**
 * Tầng Controller cho các bài viết trang Giới thiệu (T11 — UC27).
 * Khu vực ADMIN CRUD đầy đủ cả bản nháp lẫn đã xuất bản; khu vực khách chỉ đọc bản đã xuất bản.
 */

function readAboutId(rawId: string): string {
  const result = validate(aboutIdParamSchema, { id: rawId });
  if (!result.success) {
    throw new ServiceError("Mã bài viết không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

async function readAboutInput(request: Request): Promise<AboutInput> {
  const result = validate(aboutInputSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Thông tin bài viết không hợp lệ.", 422, result.fields);
  }
  return result.data;
}

/** GET /api/about — danh sách bài viết Giới thiệu đã xuất bản cho khách. */
export async function listPublicAboutController(): Promise<NextResponse> {
  return ok(await listPublicAboutPages());
}

/** GET /api/about/[slug] — chi tiết một bài viết Giới thiệu cho khách. */
export async function getPublicAboutController(rawSlug: string): Promise<NextResponse> {
  const result = validate(aboutSlugParamSchema, { slug: rawSlug });
  if (!result.success) {
    throw new ServiceError("Đường dẫn bài viết không hợp lệ.", 422, result.fields);
  }
  return ok(await getPublicAboutPageBySlug(result.data.slug));
}

/** GET /api/admin/about — danh sách bài viết Giới thiệu (kể cả bản nháp) + tìm kiếm + phân trang. */
export async function listAdminAboutController(request: Request): Promise<NextResponse> {
  await requireAdmin();
  const result = validate(aboutListQuerySchema, searchParamsToObject(new URL(request.url).searchParams));
  if (!result.success) {
    throw new ServiceError("Tham số tìm kiếm không hợp lệ.", 422, result.fields);
  }
  return ok(await listAdminAboutPages(result.data));
}

/** GET /api/admin/about/[id] — chi tiết một bài viết để chỉnh sửa (kể cả bản nháp). */
export async function getAdminAboutController(rawId: string): Promise<NextResponse> {
  await requireAdmin();
  return ok(await getAdminAboutPageById(readAboutId(rawId)));
}

/** POST /api/admin/about — tạo bài viết Giới thiệu mới (nháp hoặc xuất bản). */
export async function createAdminAboutController(request: Request): Promise<NextResponse> {
  const admin = await requireAdmin();
  return created(await createAdminAboutPage(admin.id, await readAboutInput(request)));
}

/** PUT /api/admin/about/[id] — cập nhật bài viết Giới thiệu. */
export async function updateAdminAboutController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readAboutId(rawId);
  return ok(await updateAdminAboutPage(admin.id, id, await readAboutInput(request)));
}

/** DELETE /api/admin/about/[id] — xóa bài viết Giới thiệu. */
export async function deleteAdminAboutController(rawId: string): Promise<NextResponse> {
  const admin = await requireAdmin();
  return ok(await deleteAdminAboutPage(admin.id, readAboutId(rawId)));
}

/** POST /api/admin/about/images — upload ảnh (ảnh đại diện hoặc ảnh chèn trong nội dung). */
export async function uploadAboutImageController(request: Request): Promise<NextResponse> {
  await requireAdmin();
  const formData = await request.formData();
  const file: UploadFileInput | undefined = await readFileField(formData, "image");
  if (!file) {
    throw new ServiceError("Vui lòng chọn ảnh để tải lên.", 422, [
      { field: "image", message: "Vui lòng chọn ảnh để tải lên." },
    ]);
  }
  return ok(await uploadAboutContentImage(file));
}
