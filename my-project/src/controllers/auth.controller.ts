import type { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { clearAuthCookies, readRefreshToken, setAuthCookies } from "@/lib/cookies";
import { created, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { getSessionContext } from "@/lib/request";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, validate } from "@/lib/validation";
import {
  changePassword,
  getProfile,
  loginUser,
  logoutUser,
  registerUser,
  requestPasswordReset,
  resendVerificationEmail,
  resetPassword,
  verifyEmail,
} from "@/services/auth.service";
import { rotateSessionTokens } from "@/services/session.service";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@/validators/auth.schema";

/**
 * Tầng Controller cho nhóm Xác thực & Tài khoản (T03 — UC01–UC06).
 * Chỉ nhận request, validate dữ liệu đầu vào và gọi Service; nghiệp vụ nằm ở Service.
 */

/** Đọc JSON body và validate theo schema; ném `ServiceError(422)` kèm danh sách lỗi field. */
async function readAndValidate<T>(request: Request, schema: ZodType<T>, message: string): Promise<T> {
  const body = await readJsonBody(request);
  const result = validate(schema, body);
  if (!result.success) {
    throw new ServiceError(message, 422, result.fields);
  }
  return result.data;
}

// ---------------------------------------------------------------------------
// T03.1 — Đăng ký + xác minh email + gửi lại
// ---------------------------------------------------------------------------

export async function registerController(request: Request): Promise<NextResponse> {
  const input = await readAndValidate(request, registerSchema, "Dữ liệu đăng ký không hợp lệ.");
  return created(await registerUser(input));
}

export async function verifyEmailController(request: Request): Promise<NextResponse> {
  const input = await readAndValidate(request, verifyEmailSchema, "Dữ liệu xác minh không hợp lệ.");
  const user = await verifyEmail(input);
  return ok({ message: "Xác minh email thành công. Bạn có thể đăng nhập ngay bây giờ.", user });
}

export async function resendVerificationController(request: Request): Promise<NextResponse> {
  const input = await readAndValidate(
    request,
    resendVerificationSchema,
    "Dữ liệu gửi lại không hợp lệ.",
  );
  const result = await resendVerificationEmail(input);
  return ok({
    message: result.emailSent
      ? "Đã gửi lại email xác minh. Vui lòng kiểm tra hộp thư."
      : "Chưa gửi được email xác minh. Vui lòng thử lại sau.",
    ...(result.verificationToken ? { verificationToken: result.verificationToken } : {}),
  });
}

// ---------------------------------------------------------------------------
// T03.2 — Đăng nhập / đăng xuất / refresh / thông tin tài khoản
// ---------------------------------------------------------------------------

export async function loginController(request: Request): Promise<NextResponse> {
  const input = await readAndValidate(request, loginSchema, "Dữ liệu đăng nhập không hợp lệ.");
  const result = await loginUser(input, getSessionContext(request));
  return setAuthCookies(ok(result), result.tokens);
}

export async function logoutController(): Promise<NextResponse> {
  await logoutUser(await readRefreshToken());
  return clearAuthCookies(ok({ message: "Đăng xuất thành công." }));
}

export async function refreshController(): Promise<NextResponse> {
  const session = await rotateSessionTokens(await readRefreshToken());
  return setAuthCookies(
    ok({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt.toISOString(),
    }),
    { accessToken: session.accessToken, refreshToken: session.refreshToken },
  );
}

export async function meController(): Promise<NextResponse> {
  const current = await requireAuth();
  return ok(await getProfile(current.id));
}

// ---------------------------------------------------------------------------
// T03.3 — Quên mật khẩu & đặt lại mật khẩu
// ---------------------------------------------------------------------------

export async function forgotPasswordController(request: Request): Promise<NextResponse> {
  const input = await readAndValidate(
    request,
    forgotPasswordSchema,
    "Dữ liệu không hợp lệ.",
  );
  const result = await requestPasswordReset(input);
  return ok({
    message:
      "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.",
    ...(result.resetToken ? { resetToken: result.resetToken } : {}),
  });
}

export async function resetPasswordController(request: Request): Promise<NextResponse> {
  const input = await readAndValidate(
    request,
    resetPasswordSchema,
    "Dữ liệu đặt lại mật khẩu không hợp lệ.",
  );
  await resetPassword(input);
  return ok({
    message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.",
  });
}

// ---------------------------------------------------------------------------
// T03.4 — Đổi mật khẩu
// ---------------------------------------------------------------------------

export async function changePasswordController(request: Request): Promise<NextResponse> {
  const current = await requireAuth();
  const input = await readAndValidate(
    request,
    changePasswordSchema,
    "Dữ liệu đổi mật khẩu không hợp lệ.",
  );
  const result = await changePassword(current.id, input);
  return clearAuthCookies(
    ok({
      message: "Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.",
      revokedSessions: result.revokedSessions,
    }),
  );
}
