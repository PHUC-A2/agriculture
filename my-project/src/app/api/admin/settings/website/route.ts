import {
  getAdminWebsiteSettingsController,
  updateAdminWebsiteSettingsController,
} from "@/controllers/admin-setting.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/settings/website — T10.2: đọc 9 khóa cấu hình website. */
export async function GET() {
  return handleController(() => getAdminWebsiteSettingsController());
}

/** PATCH /api/admin/settings/website — T10.2: cập nhật cấu hình (kèm upload logo/banner). */
export async function PATCH(request: Request) {
  return handleController(() => updateAdminWebsiteSettingsController(request));
}
