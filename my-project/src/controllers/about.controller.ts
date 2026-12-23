import type { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { readFileField, readFormField, type UploadFileInput } from "@/lib/form-data";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, validate } from "@/lib/validation";
import {
  getAdminAboutPage,
  getPublicAboutPage,
  publishAboutPage,
  saveAboutDraft,
  updateAdminAboutPage,
  uploadAboutContentImage,
  type AdminAboutFiles,
} from "@/services/about.service";
import { aboutUpdateSchema } from "@/validators/about.schema";

/**
 * Tầng Controller trang Giới thiệu (T11 — UC27).
 * Cập nhật nội dung hỗ trợ cả JSON lẫn multipart/form-data (kèm upload ảnh đại diện).
 */

const ABOUT_FORM_FIELDS = ["title", "thumbnail", "content", "metaTitle", "metaDescription"] as const;

async function readAboutPayload(
  request: Request,
): Promise<{ body: unknown; files: AdminAboutFiles }> {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const body: Record<string, string> = {};
    for (const field of ABOUT_FORM_FIELDS) {
      const value = readFormField(formData, field);
      if (value !== undefined) body[field] = value;
    }
    const thumbnail = await readFileField(formData, "thumbnailFile");
    return { body, files: thumbnail ? { thumbnail } : {} };
  }

  return { body: await readJsonBody(request), files: {} };
}

/** GET /api/about — khách xem trang Giới thiệu (chỉ nội dung đã xuất bản). */
export async function getPublicAboutController(): Promise<NextResponse> {
  return ok(await getPublicAboutPage());
}

/** GET /api/admin/about — ADMIN đọc nội dung để chỉnh sửa (kể cả bản nháp). */
export async function getAdminAboutController(): Promise<NextResponse> {
  await requireAdmin();
  return ok(await getAdminAboutPage());
}

/** PUT /api/admin/about — cập nhật nội dung (không đổi trạng thái xuất bản). */
export async function updateAdminAboutController(request: Request): Promise<NextResponse> {
  const admin = await requireAdmin();
  const { body, files } = await readAboutPayload(request);
  const result = validate(aboutUpdateSchema, body);
  if (!result.success) {
    throw new ServiceError("Nội dung trang Giới thiệu không hợp lệ.", 422, result.fields);
  }
  return ok(await updateAdminAboutPage(admin.id, result.data, files));
}

/** POST /api/admin/about/publish — xuất bản trang Giới thiệu. */
export async function publishAboutController(): Promise<NextResponse> {
  const admin = await requireAdmin();
  return ok(await publishAboutPage(admin.id));
}

/** POST /api/admin/about/draft — lưu bản nháp trang Giới thiệu. */
export async function draftAboutController(): Promise<NextResponse> {
  const admin = await requireAdmin();
  return ok(await saveAboutDraft(admin.id));
}

/** POST /api/admin/about/images — upload ảnh chèn trong nội dung trình soạn thảo. */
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
