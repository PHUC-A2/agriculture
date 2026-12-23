import { handleController } from "@/lib/controller";
import { registerController } from "@/controllers/auth.controller";

/** POST /api/auth/register — UC01: đăng ký tài khoản USER. */
export async function POST(request: Request) {
  return handleController(() => registerController(request));
}
