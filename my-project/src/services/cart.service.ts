import { ServiceError } from "@/lib/service-error";
import type { CartDto, CartItemDto } from "@/models/cart.model";
import {
  createCartItem,
  deleteCartItem,
  findCartByUserId,
  findCartItemById,
  findCartItemByProduct,
  getOrCreateCart,
  listCartItems,
  updateCartItemQuantity,
  type CartItemRecord,
} from "@/repositories/cart.repository";
import { findProductById, findProductsByIds } from "@/repositories/product.repository";
import type { AddCartItemInput, MergeCartInput, UpdateCartItemInput } from "@/validators/cart.schema";

/**
 * Service nghiệp vụ giỏ hàng (T05.1 + T05.2 — UC11).
 *
 * Nguyên tắc: KHÔNG tin tưởng giá/số lượng từ Frontend.
 * - Giá luôn đọc từ `products.price`.
 * - Số lượng bị chặn bởi tồn kho và chỉ cho sản phẩm đang `ACTIVE`.
 * - Giỏ hàng luôn thuộc về người dùng lấy từ JWT (`userId`), không nhận từ Frontend.
 */

const MAX_QUANTITY = 999;

/** Giỏ rỗng dùng khi người dùng chưa có giỏ trong Database. */
const EMPTY_CART: CartDto = { items: [], totalItems: 0, totalQuantity: 0, subtotal: 0 };

function toCartItemDto(item: CartItemRecord): CartItemDto {
  const unitPrice = Number(item.product.price);
  return {
    id: item.id,
    productId: item.product.id,
    productName: item.product.name,
    productSlug: item.product.slug,
    thumbnailUrl: item.product.thumbnailUrl,
    unit: item.product.unit,
    unitPrice,
    quantity: item.quantity,
    subtotal: unitPrice * item.quantity,
    stockQuantity: item.product.stockQuantity,
    isAvailable: item.product.status === "ACTIVE",
  };
}

function buildCart(items: CartItemRecord[]): CartDto {
  const mapped = items.map(toCartItemDto);
  return {
    items: mapped,
    totalItems: mapped.length,
    totalQuantity: mapped.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: mapped.reduce((sum, item) => sum + item.subtotal, 0),
  };
}

/** Đọc giỏ hàng hiện tại của người dùng (không tạo giỏ mới khi chưa có). */
async function loadCart(userId: string): Promise<CartDto> {
  const cart = await findCartByUserId(userId);
  if (!cart) return EMPTY_CART;
  return buildCart(await listCartItems(cart.id));
}

/** T05.1 — Lấy giỏ hàng kèm tạm tính (giá đọc từ DB). */
export function getCart(userId: string): Promise<CartDto> {
  return loadCart(userId);
}

/** T05.1 — Thêm sản phẩm vào giỏ (cộng dồn nếu đã có, chặn vượt tồn kho/INACTIVE). */
export async function addCartItem(userId: string, input: AddCartItemInput): Promise<CartDto> {
  const product = await findProductById(input.productId);
  if (!product) {
    throw new ServiceError("Không tìm thấy sản phẩm.", 404);
  }
  if (product.status !== "ACTIVE") {
    throw new ServiceError("Sản phẩm đã ngừng kinh doanh, không thể thêm vào giỏ hàng.", 400);
  }

  const cart = await getOrCreateCart(userId);
  const existing = await findCartItemByProduct(cart.id, product.id);
  const newQuantity = (existing?.quantity ?? 0) + input.quantity;

  if (newQuantity > MAX_QUANTITY) {
    throw new ServiceError(`Số lượng tối đa cho mỗi sản phẩm là ${MAX_QUANTITY}.`, 400);
  }
  if (newQuantity > product.stockQuantity) {
    throw new ServiceError(
      `Sản phẩm "${product.name}" chỉ còn ${product.stockQuantity} ${product.unit} trong kho.`,
      409,
    );
  }

  if (existing) {
    await updateCartItemQuantity(existing.id, newQuantity);
  } else {
    await createCartItem({ cartId: cart.id, productId: product.id, quantity: newQuantity });
  }
  return loadCart(userId);
}

/** T05.1 — Cập nhật số lượng một dòng giỏ hàng (chỉ dòng thuộc giỏ của mình). */
export async function updateCartItem(
  userId: string,
  itemId: string,
  input: UpdateCartItemInput,
): Promise<CartDto> {
  const cart = await getOrCreateCart(userId);
  const item = await findCartItemById(itemId);
  if (!item || item.cartId !== cart.id) {
    throw new ServiceError("Không tìm thấy sản phẩm trong giỏ hàng.", 404);
  }
  if (item.product.status !== "ACTIVE") {
    throw new ServiceError("Sản phẩm đã ngừng kinh doanh, vui lòng xóa khỏi giỏ hàng.", 400);
  }
  if (input.quantity > item.product.stockQuantity) {
    throw new ServiceError(
      `Sản phẩm "${item.product.name}" chỉ còn ${item.product.stockQuantity} ${item.product.unit} trong kho.`,
      409,
    );
  }

  await updateCartItemQuantity(item.id, input.quantity);
  return loadCart(userId);
}

/** T05.1 — Xóa một dòng khỏi giỏ hàng. */
export async function removeCartItem(userId: string, itemId: string): Promise<CartDto> {
  const cart = await getOrCreateCart(userId);
  const item = await findCartItemById(itemId);
  if (!item || item.cartId !== cart.id) {
    throw new ServiceError("Không tìm thấy sản phẩm trong giỏ hàng.", 404);
  }
  await deleteCartItem(item.id);
  return loadCart(userId);
}

/**
 * T05.2 — Hợp nhất giỏ Guest (localStorage) vào giỏ Database khi đăng nhập.
 * Backend kiểm tra lại sản phẩm và số lượng; bỏ qua sản phẩm đã ngừng kinh doanh/hết hàng.
 */
export async function mergeCart(userId: string, input: MergeCartInput): Promise<CartDto> {
  if (input.items.length === 0) {
    return loadCart(userId);
  }

  const cart = await getOrCreateCart(userId);
  const productIds = [...new Set(input.items.map((item) => item.productId))];
  const products = await findProductsByIds(productIds);
  const productMap = new Map(products.map((product) => [product.id, product]));

  for (const guestItem of input.items) {
    const product = productMap.get(guestItem.productId);
    // Bỏ qua sản phẩm đã xóa, ngừng kinh doanh hoặc hết hàng.
    if (!product || product.status !== "ACTIVE" || product.stockQuantity <= 0) {
      continue;
    }

    const existing = await findCartItemByProduct(cart.id, product.id);
    const merged = Math.min(
      (existing?.quantity ?? 0) + guestItem.quantity,
      product.stockQuantity,
      MAX_QUANTITY,
    );
    if (merged <= 0) continue;

    if (existing) {
      await updateCartItemQuantity(existing.id, merged);
    } else {
      await createCartItem({ cartId: cart.id, productId: product.id, quantity: merged });
    }
  }

  return loadCart(userId);
}
