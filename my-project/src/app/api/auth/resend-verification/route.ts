import { handleController } from "@/lib/controller";
import { resendVerificationController } from "@/controllers/auth.controller";

/** POST /api/auth/resend-verification — UC02: gửi lại email xác minh. */
export async function POST(request: Request) {
  return handleController(() => resendVerificationController(request));
}
