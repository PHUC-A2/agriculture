import { handleController } from "@/lib/controller";
import { resetPasswordController } from "@/controllers/auth.controller";

/** POST /api/auth/reset-password — UC05: đặt lại mật khẩu bằng token dùng 1 lần. */
export async function POST(request: Request) {
  return handleController(() => resetPasswordController(request));
}
