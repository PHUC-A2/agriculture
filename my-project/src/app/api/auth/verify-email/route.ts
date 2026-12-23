import { handleController } from "@/lib/controller";
import { verifyEmailController } from "@/controllers/auth.controller";

/** POST /api/auth/verify-email — UC02: xác minh email bằng mã OTP. */
export async function POST(request: Request) {
  return handleController(() => verifyEmailController(request));
}
