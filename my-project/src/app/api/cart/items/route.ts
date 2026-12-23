import { handleController } from "@/lib/controller";
import { addCartItemController } from "@/controllers/cart.controller";

/** POST /api/cart/items — UC11: thêm sản phẩm vào giỏ (cộng dồn nếu đã có). */
export async function POST(request: Request) {
  return handleController(() => addCartItemController(request));
}
