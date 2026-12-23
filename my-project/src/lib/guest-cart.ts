import type { CartDto, CartItemDto } from "@/models/cart.model";

/**
 * Giỏ hàng của Khách (chưa đăng nhập) — T05.2 (UC11).
 *
 * Giỏ Guest lưu tại `localStorage`, KHÔNG gửi lên máy chủ. Khi đăng nhập, Client gọi
 * `POST /api/cart/merge` để đồng bộ, sau đó xóa giỏ Guest. Máy chủ luôn kiểm tra lại
 * sản phẩm/số lượng nên dữ liệu ở đây chỉ mang tính tạm thời để hiển thị.
 */

const STORAGE_KEY = "ns_guest_cart";

/** Số lượng tối đa cho mỗi sản phẩm (khớp ràng buộc ở validator `cart.schema`). */
export const MAX_QUANTITY = 999;

export const EMPTY_CART: CartDto = { items: [], totalItems: 0, totalQuantity: 0, subtotal: 0 };

function isCartItem(value: unknown): value is CartItemDto {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.productId === "string" &&
    typeof item.productName === "string" &&
    typeof item.unitPrice === "number" &&
    typeof item.quantity === "number"
  );
}

/** Đọc giỏ Guest từ `localStorage` (trả mảng rỗng nếu chưa có/không hợp lệ). */
export function readGuestCart(): CartItemDto[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartItem);
  } catch {
    return [];
  }
}

/** Ghi giỏ Guest xuống `localStorage`. */
export function writeGuestCart(items: CartItemDto[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Trình duyệt chặn lưu trữ (chế độ riêng tư) — bỏ qua để không chặn luồng mua hàng.
  }
}

/** Xóa giỏ Guest sau khi đã hợp nhất vào giỏ Database. */
export function clearGuestCart(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Bỏ qua.
  }
}

/** Tính lại tổng tiền/tổng số lượng cho giỏ Guest. */
export function buildCartFromItems(items: CartItemDto[]): CartDto {
  return {
    items,
    totalItems: items.length,
    totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.subtotal, 0),
  };
}
