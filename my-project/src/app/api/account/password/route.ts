import { handleController } from "@/lib/controller";
import { changePasswordController } from "@/controllers/auth.controller";

/** PATCH /api/account/password — UC06: đổi mật khẩu khi đang đăng nhập (USER + ADMIN). */
export async function PATCH(request: Request) {
  return handleController(() => changePasswordController(request));
}
