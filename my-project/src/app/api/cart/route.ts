import { handleController } from "@/lib/controller";
import { getCartController } from "@/controllers/cart.controller";

/** GET /api/cart — UC11: lấy giỏ hàng kèm tạm tính (giá đọc từ DB). */
export async function GET() {
  return handleController(() => getCartController());
}
