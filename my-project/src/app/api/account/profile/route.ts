import { handleController } from "@/lib/controller";
import {
  getAccountProfileController,
  updateAccountProfileController,
} from "@/controllers/account.controller";

/** GET /api/account/profile — T07.2: thông tin hồ sơ của người dùng hiện tại. */
export async function GET() {
  return handleController(() => getAccountProfileController());
}

/** PATCH /api/account/profile — T07.2: cập nhật họ tên, SĐT, ảnh đại diện (email/role không đổi). */
export async function PATCH(request: Request) {
  return handleController(() => updateAccountProfileController(request));
}
