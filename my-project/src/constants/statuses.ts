/**
 * Nhãn tiếng Việt cho các trạng thái nghiệp vụ (dùng cho UI/UX).
 */

export const USER_STATUS_LABELS = {
  ACTIVE: "Đang hoạt động",
  LOCKED: "Đã khóa",
} as const;

export const PRODUCT_STATUS_LABELS = {
  ACTIVE: "Đang kinh doanh",
  INACTIVE: "Ngừng kinh doanh",
} as const;

export const ORDER_STATUS_LABELS = {
  PENDING_CONFIRMATION: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPING: "Đang giao hàng",
  DELIVERED: "Đã giao hàng",
  CANCELLED: "Đã hủy",
  DELIVERY_FAILED: "Giao hàng thất bại",
} as const;

export const PAYMENT_STATUS_LABELS = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  REFUNDED: "Đã hoàn tiền",
} as const;

export const PAYMENT_METHOD_LABELS = {
  QR: "Chuyển khoản QR",
  COD: "Thanh toán khi nhận hàng (COD)",
} as const;

export const INVENTORY_CHANGE_TYPE_LABELS = {
  IMPORT: "Nhập kho",
  ORDER: "Xuất kho theo đơn",
  CANCEL: "Hoàn kho do hủy đơn",
  ADJUST: "Điều chỉnh tồn kho",
} as const;

export type OrderStatusCode = keyof typeof ORDER_STATUS_LABELS;
export type PaymentStatusCode = keyof typeof PAYMENT_STATUS_LABELS;
export type PaymentMethodCode = keyof typeof PAYMENT_METHOD_LABELS;
export type ProductStatusCode = keyof typeof PRODUCT_STATUS_LABELS;
export type UserStatusCode = keyof typeof USER_STATUS_LABELS;
