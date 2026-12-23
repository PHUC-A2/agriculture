import { handleController } from "@/lib/controller";
import { logoutController } from "@/controllers/auth.controller";

/** POST /api/auth/logout — UC04: thu hồi phiên và xóa cookie xác thực. */
export async function POST() {
  return handleController(() => logoutController());
}
