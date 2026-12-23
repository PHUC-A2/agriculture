/**
 * DTO nghiệp vụ cho giỏ hàng (T05.1 / T05.2 — UC11).
 * `unitPrice`/`subtotal` là tiền VND đã chuyển từ BigInt sang number an toàn cho giao diện.
 */

export type CartItemDto = {
  /** ID dòng giỏ hàng trong Database (giỏ Guest dùng ID tạm ở phía client). */
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  thumbnailUrl: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  /** Tồn kho hiện tại để giới hạn số lượng trên giao diện. */
  stockQuantity: number;
  /** Sản phẩm còn đang kinh doanh (status = ACTIVE). */
  isAvailable: boolean;
};

export type CartDto = {
  items: CartItemDto[];
  /** Tổng số dòng sản phẩm. */
  totalItems: number;
  /** Tổng số lượng sản phẩm (dùng cho badge trên header). */
  totalQuantity: number;
  /** Tạm tính = tổng (unitPrice × quantity), luôn tính từ giá trong Database. */
  subtotal: number;
};
