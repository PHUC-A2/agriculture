import type { User } from "@/generated/prisma/client";
import { ServiceError } from "@/lib/service-error";
import { hashPassword, verifyPassword } from "@/lib/password";
import { generateOtp, generateRandomToken, hashToken, OTP_LENGTH } from "@/lib/tokens";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { DEFAULT_ROLE_ON_REGISTER } from "@/constants/roles";
import {
  toAuthUserDto,
  type AuthUserDto,
  type LoginResult,
  type RegisterResult,
  type SessionContext,
} from "@/models/auth.model";
import {
  createUser,
  existsUserByEmail,
  existsUserByPhone,
  findUserByEmail,
  findUserById,
  markUserEmailVerified,
  updateUserLastLogin,
  updateUserPassword,
} from "@/repositories/user.repository";
import {
  countEmailVerificationTokensSince,
  countPasswordResetTokensSince,
  createEmailVerificationToken,
  createPasswordResetToken,
  findEmailVerificationTokenByHash,
  findPasswordResetTokenByHash,
  invalidateUnusedEmailVerificationTokens,
  invalidateUnusedPasswordResetTokens,
  markEmailVerificationTokenUsed,
  markPasswordResetTokenUsed,
} from "@/repositories/token.repository";
import { revokeAllSessionsForUser } from "@/repositories/session.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import {
  issueSessionTokens,
  redirectPathForRole,
  revokeSessionByRefreshToken,
} from "@/services/session.service";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResendVerificationInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from "@/validators/auth.schema";

/**
 * Nghiệp vụ Xác thực & Tài khoản (T03 — UC01–UC06).
 * Tuân thủ: Argon2id, token/OTP chỉ lưu hash, không tiết lộ email tồn tại,
 * giới hạn số lần gửi lại, thu hồi phiên khi đổi/đặt lại mật khẩu.
 */

/** Hạn hiệu lực của token xác minh email / mã OTP (24 giờ — UC02). */
const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
/** Hạn hiệu lực của token đặt lại mật khẩu (30 phút — UC05). */
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;
/** Cửa sổ và số lần tối đa được phép gửi lại trong cửa sổ đó. */
const RESEND_WINDOW_MS = 60 * 60 * 1000;
const RESEND_MAX_PER_WINDOW = 5;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function nowPlus(ms: number): Date {
  return new Date(Date.now() + ms);
}

// ---------------------------------------------------------------------------
// T03.1 — Đăng ký + xác minh email + gửi lại
// ---------------------------------------------------------------------------

/** Gửi email xác minh; nuốt lỗi SMTP để tài khoản vẫn được tạo (có thể gửi lại sau). */
async function deliverVerificationEmail(user: User, code: string): Promise<boolean> {
  try {
    await sendVerificationEmail({
      to: user.email,
      fullName: user.fullName,
      code,
      email: user.email,
    });
    return true;
  } catch (error) {
    console.error("[SEND_VERIFICATION_EMAIL_FAILED]", error);
    return false;
  }
}

/** Vô hiệu hóa token cũ cùng mục đích rồi phát hành mã OTP mới (lưu hash). */
async function issueEmailVerificationCode(user: User): Promise<{ code: string; sent: boolean }> {
  await invalidateUnusedEmailVerificationTokens(user.id, new Date());

  const code = generateOtp(OTP_LENGTH);
  await createEmailVerificationToken({
    userId: user.id,
    tokenHash: hashToken(code),
    expiresAt: nowPlus(EMAIL_VERIFICATION_TTL_MS),
  });

  const sent = await deliverVerificationEmail(user, code);
  return { code, sent };
}

/** UC01 — Đăng ký tài khoản mới (mặc định role USER, status ACTIVE, chưa xác minh email). */
export async function registerUser(input: RegisterInput): Promise<RegisterResult> {
  const email = normalizeEmail(input.email);

  if (await existsUserByEmail(email)) {
    throw new ServiceError("Email này đã được sử dụng.", 409, [
      { field: "email", message: "Email này đã được sử dụng." },
    ]);
  }
  if (input.phone && (await existsUserByPhone(input.phone))) {
    throw new ServiceError("Số điện thoại này đã được sử dụng.", 409, [
      { field: "phone", message: "Số điện thoại này đã được sử dụng." },
    ]);
  }

  const passwordHash = await hashPassword(input.password);

  // Không cho phép truyền role từ request: luôn gán role mặc định USER.
  const user = await createUser({
    fullName: input.fullName,
    email,
    phone: input.phone ?? null,
    passwordHash,
    role: DEFAULT_ROLE_ON_REGISTER,
    status: "ACTIVE",
    emailVerifiedAt: null,
  });

  const { code, sent } = await issueEmailVerificationCode(user);

  return {
    user: toAuthUserDto(user),
    verificationEmailSent: sent,
    ...(env.isProduction ? {} : { verificationToken: code }),
  };
}

/** UC02 — Xác minh email bằng mã OTP (hoặc liên kết mang sẵn email + mã). */
export async function verifyEmail(input: VerifyEmailInput): Promise<AuthUserDto> {
  const user = await findUserByEmail(normalizeEmail(input.email));
  if (!user) {
    throw new ServiceError("Liên kết xác minh không hợp lệ hoặc đã hết hạn.", 400);
  }

  // Đã xác minh trước đó → trả về thành công (idempotent, không lộ thêm dữ liệu).
  if (user.emailVerifiedAt) {
    return toAuthUserDto(user);
  }

  const record = await findEmailVerificationTokenByHash(hashToken(input.token));
  if (!record || record.userId !== user.id) {
    throw new ServiceError("Mã xác minh không đúng. Vui lòng kiểm tra lại.", 400);
  }
  if (record.usedAt) {
    throw new ServiceError("Mã xác minh đã được sử dụng. Vui lòng yêu cầu gửi lại.", 400);
  }
  if (record.expiresAt.getTime() <= Date.now()) {
    throw new ServiceError("Mã xác minh đã hết hạn. Vui lòng yêu cầu gửi lại.", 400);
  }

  await markEmailVerificationTokenUsed(record.id, new Date());
  const updated = await markUserEmailVerified(user.id, new Date());
  // Vô hiệu hóa toàn bộ mã còn lại để mã chỉ dùng được một lần.
  await invalidateUnusedEmailVerificationTokens(user.id, new Date());

  return toAuthUserDto(updated);
}

/** UC02 — Gửi lại email xác minh (có giới hạn số lần trong 1 giờ). */
export async function resendVerificationEmail(
  input: ResendVerificationInput,
): Promise<{ emailSent: boolean; verificationToken?: string }> {
  const user = await findUserByEmail(normalizeEmail(input.email));
  if (!user) {
    throw new ServiceError("Không tìm thấy tài khoản với email này.", 404);
  }
  if (user.emailVerifiedAt) {
    throw new ServiceError("Tài khoản đã được xác minh email.", 409);
  }

  const createdInWindow = await countEmailVerificationTokensSince(
    user.id,
    new Date(Date.now() - RESEND_WINDOW_MS),
  );
  if (createdInWindow >= RESEND_MAX_PER_WINDOW) {
    throw new ServiceError(
      "Bạn đã yêu cầu gửi lại quá nhiều lần. Vui lòng thử lại sau ít phút.",
      429,
    );
  }

  const { code, sent } = await issueEmailVerificationCode(user);

  return {
    emailSent: sent,
    ...(env.isProduction ? {} : { verificationToken: code }),
  };
}

// ---------------------------------------------------------------------------
// T03.2 — Đăng nhập
// ---------------------------------------------------------------------------

/** UC03 — Đăng nhập; không phân biệt được email có tồn tại hay không khi sai thông tin. */
export async function loginUser(
  input: LoginInput,
  context: SessionContext = {},
): Promise<LoginResult> {
  const invalidCredentials = new ServiceError("Email hoặc mật khẩu không đúng.", 401);

  const user = await findUserByEmail(normalizeEmail(input.email));
  if (!user) throw invalidCredentials;

  const matches = await verifyPassword(user.passwordHash, input.password);
  if (!matches) throw invalidCredentials;

  if (user.status !== "ACTIVE") {
    throw new ServiceError("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.", 403);
  }
  if (!user.emailVerifiedAt) {
    throw new ServiceError(
      "Tài khoản chưa xác minh email. Vui lòng kiểm tra hộp thư để xác minh trước khi đăng nhập.",
      403,
    );
  }

  const session = await issueSessionTokens(user, context);
  const updated = await updateUserLastLogin(user.id, new Date());

  if (user.role === "ADMIN") {
    await createSystemLog({
      userId: user.id,
      action: "AUTH_ADMIN_LOGIN",
      entityType: "user",
      entityId: user.id,
      description: "Quản trị viên đăng nhập hệ thống.",
      ipAddress: context.ipAddress ?? null,
    });
  }

  return {
    user: toAuthUserDto(updated),
    tokens: { accessToken: session.accessToken, refreshToken: session.refreshToken },
    redirectTo: redirectPathForRole(user.role),
  };
}

/** UC04 — Đọc thông tin tài khoản đang đăng nhập. */
export async function getProfile(userId: string): Promise<AuthUserDto> {
  const user = await findUserById(userId);
  if (!user) {
    throw new ServiceError("Không tìm thấy tài khoản.", 404);
  }
  return toAuthUserDto(user);
}

/** UC04 — Đăng xuất: thu hồi phiên tương ứng Refresh Token; ghi log cho ADMIN. */
export async function logoutUser(
  refreshToken: string | undefined | null,
): Promise<{ revoked: boolean }> {
  const { revoked, userId } = await revokeSessionByRefreshToken(refreshToken);

  if (revoked && userId) {
    const user = await findUserById(userId);
    if (user?.role === "ADMIN") {
      await createSystemLog({
        userId: user.id,
        action: "AUTH_ADMIN_LOGOUT",
        entityType: "user",
        entityId: user.id,
        description: "Quản trị viên đăng xuất khỏi hệ thống.",
      });
    }
  }

  return { revoked };
}

// ---------------------------------------------------------------------------
// T03.3 — Quên mật khẩu & đặt lại mật khẩu
// ---------------------------------------------------------------------------

export type PasswordResetRequestResult = {
  /** Email đã được gửi hay không (chỉ dùng nội bộ, không trả ra ngoài production). */
  emailSent: boolean;
  /** Chỉ trả về ngoài môi trường production để phục vụ kiểm thử/lập trình. */
  resetToken?: string;
};

/**
 * UC05 — Yêu cầu đặt lại mật khẩu.
 * Luôn xử lý trung tính: không tiết lộ email có tồn tại hay không, kể cả khi vượt giới hạn.
 */
export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<PasswordResetRequestResult> {
  const neutral: PasswordResetRequestResult = { emailSent: false };

  const user = await findUserByEmail(normalizeEmail(input.email));
  if (!user) return neutral;

  const createdInWindow = await countPasswordResetTokensSince(
    user.id,
    new Date(Date.now() - RESEND_WINDOW_MS),
  );
  if (createdInWindow >= RESEND_MAX_PER_WINDOW) {
    return neutral;
  }

  await invalidateUnusedPasswordResetTokens(user.id, new Date());

  const token = generateRandomToken();
  await createPasswordResetToken({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: nowPlus(PASSWORD_RESET_TTL_MS),
  });

  let emailSent = false;
  try {
    await sendPasswordResetEmail({ to: user.email, fullName: user.fullName, token });
    emailSent = true;
  } catch (error) {
    console.error("[SEND_PASSWORD_RESET_EMAIL_FAILED]", error);
  }

  return {
    emailSent,
    ...(env.isProduction ? {} : { resetToken: token }),
  };
}

/** UC05 — Đặt lại mật khẩu bằng token (dùng 1 lần, hạn 30 phút) và thu hồi toàn bộ phiên cũ. */
export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const record = await findPasswordResetTokenByHash(hashToken(input.token.trim()));
  if (!record) {
    throw new ServiceError("Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.", 400);
  }
  if (record.usedAt) {
    throw new ServiceError("Liên kết đặt lại mật khẩu đã được sử dụng.", 400);
  }
  if (record.expiresAt.getTime() <= Date.now()) {
    throw new ServiceError("Liên kết đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu lại.", 400);
  }

  const user = await findUserById(record.userId);
  if (!user) {
    throw new ServiceError("Không tìm thấy tài khoản.", 404);
  }

  const passwordHash = await hashPassword(input.password);

  await markPasswordResetTokenUsed(record.id, new Date());
  await updateUserPassword(user.id, passwordHash);
  // Thu hồi mọi phiên hiện có: không tự động đăng nhập sau khi đặt lại.
  await revokeAllSessionsForUser(user.id);
  await invalidateUnusedPasswordResetTokens(user.id, new Date());

  if (user.role === "ADMIN") {
    await createSystemLog({
      userId: user.id,
      action: "AUTH_ADMIN_PASSWORD_RESET",
      entityType: "user",
      entityId: user.id,
      description: "Đặt lại mật khẩu quản trị viên qua email khôi phục.",
    });
  }
}

// ---------------------------------------------------------------------------
// T03.4 — Đổi mật khẩu (dùng chung USER/ADMIN)
// ---------------------------------------------------------------------------

/** UC06 — Đổi mật khẩu khi đang đăng nhập; thu hồi mọi phiên để buộc đăng nhập lại. */
export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
): Promise<{ revokedSessions: number }> {
  const user = await findUserById(userId);
  if (!user) {
    throw new ServiceError("Không tìm thấy tài khoản.", 404);
  }

  const currentMatches = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!currentMatches) {
    throw new ServiceError("Mật khẩu hiện tại không đúng.", 400, [
      { field: "currentPassword", message: "Mật khẩu hiện tại không đúng." },
    ]);
  }

  const sameAsCurrent = await verifyPassword(user.passwordHash, input.newPassword);
  if (sameAsCurrent) {
    throw new ServiceError("Mật khẩu mới không được trùng mật khẩu hiện tại.", 400, [
      { field: "newPassword", message: "Mật khẩu mới không được trùng mật khẩu hiện tại." },
    ]);
  }

  const passwordHash = await hashPassword(input.newPassword);
  await updateUserPassword(user.id, passwordHash);
  const revokedSessions = await revokeAllSessionsForUser(user.id);

  if (user.role === "ADMIN") {
    await createSystemLog({
      userId: user.id,
      action: "AUTH_ADMIN_PASSWORD_CHANGE",
      entityType: "user",
      entityId: user.id,
      description: "Quản trị viên đổi mật khẩu; toàn bộ phiên đã bị thu hồi.",
    });
  }

  return { revokedSessions };
}
