import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `carts` + `cart_items` (T05.1 / T05.2 — UC11).
 * Chỉ chứa câu truy vấn dữ liệu, không chứa nghiệp vụ.
 */

export const CART_ITEM_INCLUDE = {
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
      thumbnailUrl: true,
      unit: true,
      price: true,
      stockQuantity: true,
      status: true,
    },
  },
} satisfies Prisma.CartItemInclude;

export type CartItemRecord = Prisma.CartItemGetPayload<{ include: typeof CART_ITEM_INCLUDE }>;

export type CartKey = { id: string; userId: string };

/** Lấy giỏ hàng của người dùng, tạo mới nếu chưa có (carts.user_id UNIQUE). */
export function getOrCreateCart(userId: string): Promise<CartKey> {
  return prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: { id: true, userId: true },
  });
}

export function findCartByUserId(userId: string): Promise<CartKey | null> {
  return prisma.cart.findUnique({ where: { userId }, select: { id: true, userId: true } });
}

export function listCartItems(cartId: string): Promise<CartItemRecord[]> {
  return prisma.cartItem.findMany({
    where: { cartId },
    orderBy: { createdAt: "asc" },
    include: CART_ITEM_INCLUDE,
  });
}

export function findCartItemById(id: string): Promise<CartItemRecord | null> {
  return prisma.cartItem.findUnique({ where: { id }, include: CART_ITEM_INCLUDE });
}

export function findCartItemByProduct(
  cartId: string,
  productId: string,
): Promise<CartItemRecord | null> {
  return prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId, productId } },
    include: CART_ITEM_INCLUDE,
  });
}

export function createCartItem(data: {
  cartId: string;
  productId: string;
  quantity: number;
}): Promise<CartItemRecord> {
  return prisma.cartItem.create({ data, include: CART_ITEM_INCLUDE });
}

export function updateCartItemQuantity(id: string, quantity: number): Promise<CartItemRecord> {
  return prisma.cartItem.update({
    where: { id },
    data: { quantity },
    include: CART_ITEM_INCLUDE,
  });
}

export function deleteCartItem(id: string): Promise<unknown> {
  return prisma.cartItem.delete({ where: { id } });
}

export function clearCartItems(cartId: string): Promise<Prisma.BatchPayload> {
  return prisma.cartItem.deleteMany({ where: { cartId } });
}
