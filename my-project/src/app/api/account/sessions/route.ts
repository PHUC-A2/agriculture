import { handleController } from "@/lib/controller";
import { listAccountSessionsController } from "@/controllers/account.controller";

/** GET /api/account/sessions — T07.3: danh sách phiên thiết bị đang hoạt động. */
export async function GET() {
  return handleController(() => listAccountSessionsController());
}
