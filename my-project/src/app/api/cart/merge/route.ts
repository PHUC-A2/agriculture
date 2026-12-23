import { handleController } from "@/lib/controller";
import { mergeCartController } from "@/controllers/cart.controller";

/** POST /api/cart/merge — UC11: hợp nhất giỏ Guest (localStorage) vào giỏ Database khi đăng nhập. */
export async function POST(request: Request) {
  return handleController(() => mergeCartController(request));
}
