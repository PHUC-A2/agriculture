import { handleController } from "@/lib/controller";
import { forgotPasswordController } from "@/controllers/auth.controller";

/** POST /api/auth/forgot-password — UC05: yêu cầu đặt lại mật khẩu (trả thông báo trung tính). */
export async function POST(request: Request) {
  return handleController(() => forgotPasswordController(request));
}
