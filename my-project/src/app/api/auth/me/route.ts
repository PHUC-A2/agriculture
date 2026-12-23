import { handleController } from "@/lib/controller";
import { meController } from "@/controllers/auth.controller";

/** GET /api/auth/me — UC04: thông tin tài khoản đang đăng nhập. */
export async function GET() {
  return handleController(() => meController());
}
