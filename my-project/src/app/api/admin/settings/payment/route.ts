import {
  getAdminPaymentSettingsController,
  updateAdminPaymentSettingsController,
} from "@/controllers/admin-setting.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/settings/payment — T10.3: đọc cấu hình thanh toán hiện hành. */
export async function GET() {
  return handleController(() => getAdminPaymentSettingsController());
}

/** PATCH /api/admin/settings/payment — T10.3: cập nhật cấu hình ngân hàng/QR. */
export async function PATCH(request: Request) {
  return handleController(() => updateAdminPaymentSettingsController(request));
}
