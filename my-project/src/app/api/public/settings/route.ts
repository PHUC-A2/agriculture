import { handleController } from "@/lib/controller";
import { settingsController } from "@/controllers/catalog.controller";

/** GET /api/public/settings — T04.4: cấu hình website công khai (header/footer/about/contact). */
export async function GET() {
  return handleController(() => settingsController());
}
