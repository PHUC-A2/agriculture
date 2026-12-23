import type { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { created, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, validate } from "@/lib/validation";
import {
  addCartItem,
  getCart,
  mergeCart,
  removeCartItem,
  updateCartItem,
} from "@/services/cart.service";
import {
  addCartItemSchema,
  cartItemIdParamSchema,
  mergeCartSchema,
  updateCartItemSchema,
} from "@/validators/cart.schema";

/**
 * Tầng Controller cho giỏ hàng (T05.1 + T05.2 — UC11).
 * Người dùng luôn lấy từ JWT (`requireAuth`); không nhận `userId` từ Frontend.
 */

async function readAndValidate<T>(request: Request, schema: ZodType<T>, message: string): Promise<T> {
  const body = await readJsonBody(request);
  const result = validate(schema, body);
  if (!result.success) {
    throw new ServiceError(message, 422, result.fields);
  }
  return result.data;
}

function readCartItemId(itemId: string): string {
  const result = validate(cartItemIdParamSchema, { id: itemId });
  if (!result.success) {
    throw new ServiceError("Mã dòng giỏ hàng không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

/** GET /api/cart — lấy giỏ hàng + tạm tính. */
export async function getCartController(): Promise<NextResponse> {
  const user = await requireAuth();
  return ok(await getCart(user.id));
}

/** POST /api/cart/items — thêm sản phẩm (cộng dồn nếu đã có). */
export async function addCartItemController(request: Request): Promise<NextResponse> {
  const user = await requireAuth();
  const input = await readAndValidate(
    request,
    addCartItemSchema,
    "Dữ liệu thêm vào giỏ hàng không hợp lệ.",
  );
  return created(await addCartItem(user.id, input));
}

/** PATCH /api/cart/items/[id] — cập nhật số lượng. */
export async function updateCartItemController(
  request: Request,
  itemId: string,
): Promise<NextResponse> {
  const user = await requireAuth();
  const id = readCartItemId(itemId);
  const input = await readAndValidate(request, updateCartItemSchema, "Số lượng không hợp lệ.");
  return ok(await updateCartItem(user.id, id, input));
}

/** DELETE /api/cart/items/[id] — xóa dòng khỏi giỏ. */
export async function removeCartItemController(itemId: string): Promise<NextResponse> {
  const user = await requireAuth();
  return ok(await removeCartItem(user.id, readCartItemId(itemId)));
}

/** POST /api/cart/merge — hợp nhất giỏ Guest (localStorage) vào giỏ DB. */
export async function mergeCartController(request: Request): Promise<NextResponse> {
  const user = await requireAuth();
  const input = await readAndValidate(request, mergeCartSchema, "Dữ liệu giỏ hàng không hợp lệ.");
  return ok(await mergeCart(user.id, input));
}
