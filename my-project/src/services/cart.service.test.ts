import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Cart Service (T05.1 + T05.2 — UC11) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  cartRepo: {
    getOrCreateCart: vi.fn(),
    findCartByUserId: vi.fn(),
    listCartItems: vi.fn(),
    findCartItemById: vi.fn(),
    findCartItemByProduct: vi.fn(),
    createCartItem: vi.fn(),
    updateCartItemQuantity: vi.fn(),
    deleteCartItem: vi.fn(),
  },
  productRepo: {
    findProductById: vi.fn(),
    findProductsByIds: vi.fn(),
  },
}));

vi.mock("@/repositories/cart.repository", () => m.cartRepo);
vi.mock("@/repositories/product.repository", () => m.productRepo);

import { ServiceError } from "@/lib/service-error";
import {
  addCartItem,
  getCart,
  mergeCart,
  removeCartItem,
  updateCartItem,
} from "@/services/cart.service";

const USER_ID = "user-1";
const CART_ID = "cart-1";

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: "p-1",
    name: "Cà chua",
    slug: "ca-chua",
    thumbnailUrl: null,
    unit: "kg",
    price: BigInt(25000),
    stockQuantity: 10,
    status: "ACTIVE",
    ...overrides,
  };
}

function cartItem(overrides: Record<string, unknown> = {}) {
  const { product: productOverride, ...rest } = overrides;
  return {
    id: "ci-1",
    cartId: CART_ID,
    productId: "p-1",
    quantity: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
    product: product((productOverride as Record<string, unknown>) ?? {}),
    ...rest,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  m.cartRepo.findCartByUserId.mockResolvedValue({ id: CART_ID, userId: USER_ID });
  m.cartRepo.getOrCreateCart.mockResolvedValue({ id: CART_ID, userId: USER_ID });
  m.cartRepo.listCartItems.mockResolvedValue([]);
});

describe("getCart", () => {
  it("trả giỏ rỗng khi người dùng chưa có giỏ", async () => {
    m.cartRepo.findCartByUserId.mockResolvedValue(null);

    const cart = await getCart(USER_ID);

    expect(cart).toEqual({ items: [], totalItems: 0, totalQuantity: 0, subtotal: 0 });
    expect(m.cartRepo.listCartItems).not.toHaveBeenCalled();
  });

  it("tính tạm tính từ giá trong Database và trả đúng định dạng DTO", async () => {
    m.cartRepo.listCartItems.mockResolvedValue([
      cartItem({ id: "ci-1", quantity: 2, product: { id: "p-1", price: BigInt(25000) } }),
      cartItem({ id: "ci-2", productId: "p-2", quantity: 3, product: { id: "p-2", price: BigInt(10000) } }),
    ]);

    const cart = await getCart(USER_ID);

    expect(cart.totalItems).toBe(2);
    expect(cart.totalQuantity).toBe(5);
    expect(cart.subtotal).toBe(25000 * 2 + 10000 * 3);
    expect(cart.items[0]).toMatchObject({ unitPrice: 25000, subtotal: 50000, stockQuantity: 10, isAvailable: true });
  });
});

describe("addCartItem", () => {
  it("báo 404 khi sản phẩm không tồn tại", async () => {
    m.productRepo.findProductById.mockResolvedValue(null);

    await expect(addCartItem(USER_ID, { productId: "p-x", quantity: 1 })).rejects.toMatchObject({
      status: 404,
    });
  });

  it("chặn sản phẩm ngừng kinh doanh (INACTIVE)", async () => {
    m.productRepo.findProductById.mockResolvedValue(product({ status: "INACTIVE" }));

    await expect(addCartItem(USER_ID, { productId: "p-1", quantity: 1 })).rejects.toMatchObject({
      status: 400,
    });
    expect(m.cartRepo.createCartItem).not.toHaveBeenCalled();
  });

  it("tạo dòng mới khi sản phẩm chưa có trong giỏ", async () => {
    m.productRepo.findProductById.mockResolvedValue(product());
    m.cartRepo.findCartItemByProduct.mockResolvedValue(null);

    await addCartItem(USER_ID, { productId: "p-1", quantity: 2 });

    expect(m.cartRepo.createCartItem).toHaveBeenCalledWith({
      cartId: CART_ID,
      productId: "p-1",
      quantity: 2,
    });
  });

  it("cộng dồn số lượng khi sản phẩm đã có trong giỏ (không tạo dòng trùng)", async () => {
    m.productRepo.findProductById.mockResolvedValue(product());
    m.cartRepo.findCartItemByProduct.mockResolvedValue(cartItem({ quantity: 3 }));

    await addCartItem(USER_ID, { productId: "p-1", quantity: 2 });

    expect(m.cartRepo.updateCartItemQuantity).toHaveBeenCalledWith("ci-1", 5);
    expect(m.cartRepo.createCartItem).not.toHaveBeenCalled();
  });

  it("chặn thêm vượt tồn kho (409)", async () => {
    m.productRepo.findProductById.mockResolvedValue(product({ stockQuantity: 4 }));
    m.cartRepo.findCartItemByProduct.mockResolvedValue(cartItem({ quantity: 3 }));

    await expect(addCartItem(USER_ID, { productId: "p-1", quantity: 2 })).rejects.toMatchObject({
      status: 409,
    });
  });
});

describe("updateCartItem", () => {
  it("báo 404 khi dòng giỏ thuộc giỏ của người khác", async () => {
    m.cartRepo.findCartItemById.mockResolvedValue(cartItem({ cartId: "other-cart" }));

    const error = await updateCartItem(USER_ID, "ci-1", { quantity: 5 }).catch((e) => e);

    expect(error).toBeInstanceOf(ServiceError);
    expect(error.status).toBe(404);
  });

  it("cập nhật số lượng khi hợp lệ", async () => {
    m.cartRepo.findCartItemById.mockResolvedValue(cartItem({ quantity: 1 }));

    await updateCartItem(USER_ID, "ci-1", { quantity: 5 });

    expect(m.cartRepo.updateCartItemQuantity).toHaveBeenCalledWith("ci-1", 5);
  });

  it("chặn cập nhật vượt tồn kho", async () => {
    m.cartRepo.findCartItemById.mockResolvedValue(cartItem({ product: { stockQuantity: 2 } }));

    await expect(updateCartItem(USER_ID, "ci-1", { quantity: 5 })).rejects.toMatchObject({ status: 409 });
  });
});

describe("removeCartItem", () => {
  it("xóa dòng giỏ hợp lệ", async () => {
    m.cartRepo.findCartItemById.mockResolvedValue(cartItem());

    await removeCartItem(USER_ID, "ci-1");

    expect(m.cartRepo.deleteCartItem).toHaveBeenCalledWith("ci-1");
  });

  it("báo 404 khi dòng giỏ không thuộc người dùng", async () => {
    m.cartRepo.findCartItemById.mockResolvedValue(cartItem({ cartId: "other-cart" }));

    await expect(removeCartItem(USER_ID, "ci-1")).rejects.toMatchObject({ status: 404 });
    expect(m.cartRepo.deleteCartItem).not.toHaveBeenCalled();
  });
});

describe("mergeCart", () => {
  it("cộng dồn giỏ Guest vào giỏ DB và bỏ qua sản phẩm ngừng kinh doanh", async () => {
    m.productRepo.findProductsByIds.mockResolvedValue([
      product({ id: "p-1", stockQuantity: 10 }),
      product({ id: "p-2", status: "INACTIVE" }),
    ]);
    m.cartRepo.findCartItemByProduct.mockResolvedValue(null);

    await mergeCart(USER_ID, {
      items: [
        { productId: "p-1", quantity: 2 },
        { productId: "p-2", quantity: 5 },
      ],
    });

    expect(m.cartRepo.createCartItem).toHaveBeenCalledTimes(1);
    expect(m.cartRepo.createCartItem).toHaveBeenCalledWith({
      cartId: CART_ID,
      productId: "p-1",
      quantity: 2,
    });
  });

  it("giới hạn số lượng hợp nhất không vượt tồn kho", async () => {
    m.productRepo.findProductsByIds.mockResolvedValue([product({ id: "p-1", stockQuantity: 3 })]);
    m.cartRepo.findCartItemByProduct.mockResolvedValue(cartItem({ quantity: 2 }));

    await mergeCart(USER_ID, { items: [{ productId: "p-1", quantity: 5 }] });

    expect(m.cartRepo.updateCartItemQuantity).toHaveBeenCalledWith("ci-1", 3);
  });

  it("không thao tác gì khi giỏ Guest rỗng", async () => {
    await mergeCart(USER_ID, { items: [] });

    expect(m.productRepo.findProductsByIds).not.toHaveBeenCalled();
    expect(m.cartRepo.getOrCreateCart).not.toHaveBeenCalled();
  });
});
