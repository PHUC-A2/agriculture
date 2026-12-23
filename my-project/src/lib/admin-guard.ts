import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { getCurrentSessionUser } from "@/lib/auth";
import type { AuthUserDto } from "@/models/auth.model";

/**
 * Chặn truy cập khu vực quản trị ở phía server (T08):
 * - Chưa đăng nhập → chuyển tới trang đăng nhập kèm `next`.
 * - Đã đăng nhập nhưng không phải ADMIN → chuyển về trang chủ.
 */
export async function requireAdminPage(nextPath: string): Promise<AuthUserDto> {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect(`${ROUTES.auth.login}?next=${encodeURIComponent(nextPath)}`);
  }
  if (user.role !== "ADMIN") {
    redirect(ROUTES.public.home);
  }
  return user;
}
