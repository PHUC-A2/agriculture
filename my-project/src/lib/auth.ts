import { verifyAccessToken } from "@/lib/jwt";
import { readAccessToken } from "@/lib/cookies";
import { findUserById } from "@/repositories/user.repository";
import { toAuthUserDto, type AuthUserDto } from "@/models/auth.model";
import { ServiceError } from "@/lib/service-error";
import type { AuthenticatedUser } from "@/types";

/**
 * Lớp xác thực phía server. Hash/verify mật khẩu nằm ở `src/lib/password.ts`
 * (tách riêng để script Node có thể tái sử dụng).
 */
export { hashPassword, verifyPassword } from "@/lib/password";

/**
 * Lấy người dùng hiện tại từ Access Token trong HttpOnly Cookie.
 * Đây là lớp xác thực sơ bộ; việc kiểm tra quyền chi tiết vẫn phải thực hiện ở từng API.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const token = await readAccessToken();
  if (!token) return null;
  const payload = await verifyAccessToken(token);
  if (!payload) return null;
  return {
    id: payload.sub,
    email: "",
    role: payload.role,
    sessionId: payload.sessionId,
  };
}

export function isAdmin(user: AuthenticatedUser | null): boolean {
  return user?.role === "ADMIN";
}

/**
 * Bắt buộc đã đăng nhập — ném `ServiceError(401)` khi thiếu/sai Access Token.
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new ServiceError("Bạn cần đăng nhập để thực hiện thao tác này.", 401);
  }
  return user;
}

/**
 * Bắt buộc vai trò ADMIN — ném 401 khi chưa đăng nhập, 403 khi sai vai trò.
 * Mọi API quản trị phải kiểm tra quyền ở phía server, không tin Frontend.
 */
export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN") {
    throw new ServiceError("Bạn không có quyền truy cập khu vực quản trị.", 403);
  }
  return user;
}

/**
 * Đọc người dùng đầy đủ từ Database theo Access Token (dùng cho layout/page).
 * Trả `null` nếu chưa đăng nhập hoặc tài khoản đã bị khóa.
 */
export async function getCurrentSessionUser(): Promise<AuthUserDto | null> {
  const current = await getCurrentUser();
  if (!current) return null;
  const user = await findUserById(current.id);
  if (!user || user.status !== "ACTIVE") return null;
  return toAuthUserDto(user);
}
