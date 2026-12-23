import type { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, validate } from "@/lib/validation";
import {
  listAccountSessions,
  updateProfile,
  type AvatarUploadInput,
} from "@/services/account.service";
import { getProfile } from "@/services/auth.service";
import { updateProfileSchema, type UpdateProfileInput } from "@/validators/account.schema";

/**
 * Tầng Controller cho khu vực tài khoản USER (T07 — UC16, UC17).
 * Người dùng luôn lấy từ JWT (`requireAuth`); không nhận `userId`/`role`/`email` từ Frontend.
 */

/** Đọc một field dạng chuỗi từ FormData, phân biệt "không gửi" (undefined) với "gửi rỗng" (""). */
function readFormField(formData: FormData, name: string): string | undefined {
  if (!formData.has(name)) return undefined;
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

/**
 * PATCH hồ sơ có thể nhận JSON (cập nhật chữ) hoặc multipart/form-data (kèm ảnh đại diện).
 */
async function readProfilePayload(
  request: Request,
): Promise<{ body: unknown; avatar?: AvatarUploadInput }> {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const body: Record<string, string> = {};
    const fullName = readFormField(formData, "fullName");
    const phone = readFormField(formData, "phone");
    const avatarUrl = readFormField(formData, "avatarUrl");
    if (fullName !== undefined) body.fullName = fullName;
    if (phone !== undefined) body.phone = phone;
    if (avatarUrl !== undefined) body.avatarUrl = avatarUrl;

    const file = formData.get("avatar");
    const avatar =
      file instanceof File && file.size > 0
        ? {
            buffer: Buffer.from(await file.arrayBuffer()),
            mimeType: file.type,
            size: file.size,
          }
        : undefined;

    return { body, avatar };
  }

  return { body: await readJsonBody(request) };
}

/** GET /api/account/profile — thông tin hồ sơ hiện tại của người dùng. */
export async function getAccountProfileController(): Promise<NextResponse> {
  const user = await requireAuth();
  return ok(await getProfile(user.id));
}

/** PATCH /api/account/profile — cập nhật họ tên, SĐT, ảnh đại diện (không đổi email/role). */
export async function updateAccountProfileController(request: Request): Promise<NextResponse> {
  const user = await requireAuth();
  const { body, avatar } = await readProfilePayload(request);
  const result = validate(updateProfileSchema, body);
  if (!result.success) {
    throw new ServiceError("Thông tin hồ sơ không hợp lệ.", 422, result.fields);
  }
  const input: UpdateProfileInput = result.data;
  return ok(await updateProfile(user.id, input, avatar));
}

/** GET /api/account/sessions — danh sách phiên thiết bị đang hoạt động (T07.3). */
export async function listAccountSessionsController(): Promise<NextResponse> {
  const user = await requireAuth();
  return ok({ sessions: await listAccountSessions(user.id, user.sessionId) });
}
