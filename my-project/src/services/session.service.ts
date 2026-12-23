import type { User } from "@/generated/prisma/client";
import { ServiceError } from "@/lib/service-error";
import { generateSessionId, hashToken, safeCompare } from "@/lib/tokens";
import {
  REFRESH_TOKEN_TTL_SECONDS,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/jwt";
import { ROUTES } from "@/constants/routes";
import type { AuthTokens, SessionContext } from "@/models/auth.model";
import {
  createSession,
  findSessionById,
  revokeAllSessionsForUser,
  revokeSession,
  rotateSessionToken,
} from "@/repositories/session.repository";
import { findUserById } from "@/repositories/user.repository";

/**
 * Nghiệp vụ phiên đăng nhập (T03.2 — UC03, UC04):
 * cấp phát / luân chuyển (rotation) / thu hồi Refresh Token gắn với bảng `user_sessions`.
 *
 * Tách riêng khỏi `auth.service.ts` để `src/proxy.ts` có thể tái sử dụng mà
 * không kéo theo phụ thuộc Argon2id (native module) vào middleware bundle.
 */

export type IssuedSession = AuthTokens & {
  sessionId: string;
  refreshTokenHash: string;
  expiresAt: Date;
};

function buildRefreshExpiry(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);
}

/** Điều hướng theo vai trò: ADMIN → /admin/dashboard, USER → /. */
export function redirectPathForRole(role: User["role"]): string {
  return role === "ADMIN" ? ROUTES.admin.dashboard : ROUTES.public.home;
}

/** Tạo phiên mới + cặp Access/Refresh Token và lưu hash Refresh Token vào `user_sessions`. */
export async function issueSessionTokens(
  user: User,
  context: SessionContext = {},
): Promise<IssuedSession> {
  const sessionId = generateSessionId();
  const refreshToken = await signRefreshToken({ sub: user.id, sessionId, type: "refresh" });
  const expiresAt = buildRefreshExpiry();
  const refreshTokenHash = hashToken(refreshToken);

  await createSession({
    id: sessionId,
    userId: user.id,
    refreshTokenHash,
    expiresAt,
    userAgent: context.userAgent ?? null,
    ipAddress: context.ipAddress ?? null,
  });

  const accessToken = await signAccessToken({ sub: user.id, role: user.role, sessionId });

  return { accessToken, refreshToken, sessionId, refreshTokenHash, expiresAt };
}

/**
 * Refresh rotation: kiểm tra chữ ký/hạn/phiên/hash/tài khoản còn hoạt động
 * rồi cấp cặp token mới. Nếu phát hiện dùng lại Refresh Token cũ → thu hồi toàn bộ phiên.
 */
export async function rotateSessionTokens(
  refreshToken: string | undefined | null,
): Promise<IssuedSession> {
  if (!refreshToken) {
    throw new ServiceError("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.", 401);
  }

  const payload = await verifyRefreshToken(refreshToken);
  if (!payload) {
    throw new ServiceError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", 401);
  }

  const session = await findSessionById(payload.sessionId);
  if (
    !session ||
    session.userId !== payload.sub ||
    session.revokedAt !== null ||
    session.expiresAt.getTime() <= Date.now()
  ) {
    throw new ServiceError("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.", 401);
  }

  const providedHash = hashToken(refreshToken);
  if (!safeCompare(providedHash, session.refreshTokenHash)) {
    // Refresh Token cũ bị dùng lại → coi như phiên đã bị xâm phạm, thu hồi toàn bộ.
    await revokeAllSessionsForUser(session.userId);
    throw new ServiceError("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.", 401);
  }

  const user = await findUserById(session.userId);
  if (!user) {
    throw new ServiceError("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.", 401);
  }
  if (user.status !== "ACTIVE") {
    throw new ServiceError("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.", 403);
  }

  const refreshTokenNew = await signRefreshToken({
    sub: user.id,
    sessionId: session.id,
    type: "refresh",
  });
  const refreshTokenHash = hashToken(refreshTokenNew);
  const expiresAt = buildRefreshExpiry();

  const rotated = await rotateSessionToken(session.id, {
    refreshTokenHash,
    expiresAt,
    currentHash: session.refreshTokenHash,
  });
  if (!rotated) {
    throw new ServiceError(
      "Phiên đăng nhập vừa được làm mới ở thiết bị khác. Vui lòng thử lại.",
      409,
    );
  }

  const accessToken = await signAccessToken({
    sub: user.id,
    role: user.role,
    sessionId: session.id,
  });

  return { accessToken, refreshToken: refreshTokenNew, sessionId: session.id, refreshTokenHash, expiresAt };
}

/** Thu hồi phiên tương ứng với Refresh Token (đăng xuất). */
export async function revokeSessionByRefreshToken(
  refreshToken: string | undefined | null,
): Promise<{ revoked: boolean; userId: string | null }> {
  if (!refreshToken) return { revoked: false, userId: null };

  const payload = await verifyRefreshToken(refreshToken);
  if (!payload) return { revoked: false, userId: null };

  const count = await revokeSession(payload.sessionId);
  return { revoked: count > 0, userId: payload.sub };
}
