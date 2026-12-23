import type { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { readFileField, readFormField } from "@/lib/form-data";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, validate } from "@/lib/validation";
import {
  getAdminPaymentSettings,
  getAdminWebsiteSettings,
  updateAdminPaymentSettings,
  updateAdminWebsiteSettings,
  type AdminWebsiteSettingsFiles,
  type SettingsImageInput,
} from "@/services/admin-setting.service";
import {
  paymentSettingsUpdateSchema,
  websiteSettingsUpdateSchema,
} from "@/validators/admin-setting.schema";

/**
 * Tầng Controller cấu hình hệ thống (T10.2, T10.3 — UC25, UC26).
 * Cấu hình website hỗ trợ cả JSON lẫn multipart/form-data (upload logo/banner).
 */

const WEBSITE_FORM_FIELDS = [
  "siteName",
  "siteLogo",
  "siteDescription",
  "homeBanner",
  "aboutContent",
  "contactPhone",
  "contactEmail",
  "contactAddress",
  "footerContent",
] as const;

async function readWebsitePayload(
  request: Request,
): Promise<{ body: unknown; files: AdminWebsiteSettingsFiles }> {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const body: Record<string, string> = {};
    for (const field of WEBSITE_FORM_FIELDS) {
      const value = readFormField(formData, field);
      if (value !== undefined) body[field] = value;
    }
    const logo = await readFileField(formData, "logo");
    const banner = await readFileField(formData, "banner");
    return { body, files: { logo, banner } };
  }

  return { body: await readJsonBody(request), files: {} };
}

function toFiles(
  value: SettingsImageInput | undefined,
): { buffer: Buffer; mimeType: string } | undefined {
  return value ? { buffer: value.buffer, mimeType: value.mimeType } : undefined;
}

/** GET /api/admin/settings/website — đọc 9 khóa cấu hình website. */
export async function getAdminWebsiteSettingsController(): Promise<NextResponse> {
  await requireAdmin();
  return ok(await getAdminWebsiteSettings());
}

/** PATCH /api/admin/settings/website — cập nhật cấu hình (kèm upload logo/banner). */
export async function updateAdminWebsiteSettingsController(request: Request): Promise<NextResponse> {
  const admin = await requireAdmin();
  const { body, files } = await readWebsitePayload(request);
  const result = validate(websiteSettingsUpdateSchema, body);
  if (!result.success) {
    throw new ServiceError("Thông tin cấu hình website không hợp lệ.", 422, result.fields);
  }
  return ok(
    await updateAdminWebsiteSettings(admin.id, result.data, {
      logo: toFiles(files.logo),
      banner: toFiles(files.banner),
    }),
  );
}

/** GET /api/admin/settings/payment — đọc cấu hình thanh toán hiện hành. */
export async function getAdminPaymentSettingsController(): Promise<NextResponse> {
  await requireAdmin();
  return ok(await getAdminPaymentSettings());
}

/** PATCH /api/admin/settings/payment — cập nhật cấu hình ngân hàng/QR. */
export async function updateAdminPaymentSettingsController(request: Request): Promise<NextResponse> {
  const admin = await requireAdmin();
  const result = validate(paymentSettingsUpdateSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Thông tin cấu hình thanh toán không hợp lệ.", 422, result.fields);
  }
  return ok(await updateAdminPaymentSettings(admin.id, result.data));
}
