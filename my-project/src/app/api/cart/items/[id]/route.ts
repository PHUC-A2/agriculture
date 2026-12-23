import { handleController } from "@/lib/controller";
import { removeCartItemController, updateCartItemController } from "@/controllers/cart.controller";

/** PATCH /api/cart/items/[id] — UC11: cập nhật số lượng một dòng giỏ hàng. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => updateCartItemController(request, id));
}

/** DELETE /api/cart/items/[id] — UC11: xóa một dòng khỏi giỏ hàng. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => removeCartItemController(id));
}
