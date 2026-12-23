import { verifyAccessToken } from "@/lib/jwt";
import { readAccessToken } from "@/lib/cookies";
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
