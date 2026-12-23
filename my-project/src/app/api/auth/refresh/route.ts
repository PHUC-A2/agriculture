import { handleController } from "@/lib/controller";
import { refreshController } from "@/controllers/auth.controller";

/** POST /api/auth/refresh — UC04: refresh rotation cho cặp Access/Refresh Token. */
export async function POST() {
  return handleController(() => refreshController());
}
