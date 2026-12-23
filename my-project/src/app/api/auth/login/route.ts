import { handleController } from "@/lib/controller";
import { loginController } from "@/controllers/auth.controller";

/** POST /api/auth/login — UC03: đăng nhập, cấp JWT qua HttpOnly Cookie. */
export async function POST(request: Request) {
  return handleController(() => loginController(request));
}
