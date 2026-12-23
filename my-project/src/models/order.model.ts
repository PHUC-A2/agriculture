import type {
  OrderStatusCode,
  PaymentMethodCode,
  PaymentStatusCode,
} from "@/constants/statuses";

/**
 * DTO nghiệp vụ cho đơn hàng (T05.4, T06.1–T06.3 — UC12–UC15).
 * Tiền tệ VND chuyển từ BigInt sang number (an toàn với Number).
 */

export type OrderItemDto = {
  id: string;
  productId: string | null;
  productName: string;
  productImage: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
};

export type OrderStatusHistoryDto = {
  id: string;
  oldStatus: string | null;
  newStatus: OrderStatusCode;
  note: string | null;
  createdAt: string;
};

/** Thông tin thanh toán kèm trong chi tiết đơn (đã snapshot theo đơn). */
export type OrderPaymentSummaryDto = {
  id: string;
  paymentMethod: PaymentMethodCode;
  status: PaymentStatusCode;
  amount: number;
  transferContent: string;
  qrCodeUrl: string | null;
  paidAt: string | null;
  /** Ngân hàng nhận (lấy từ snapshot QR của đơn, hoặc cấu hình hiện hành). */
  bankCode: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
};

export type OrderSummaryDto = {
  id: string;
  orderCode: string;
  status: OrderStatusCode;
  paymentMethod: PaymentMethodCode;
  totalAmount: number;
  itemCount: number;
  totalQuantity: number;
  createdAt: string;
  /** Sản phẩm đầu tiên để hiển thị nhanh trong danh sách. */
  firstItemName: string | null;
  firstItemImage: string | null;
};

export type OrderDetailDto = {
  id: string;
  orderCode: string;
  status: OrderStatusCode;
  paymentMethod: PaymentMethodCode;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note: string | null;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  createdAt: string;
  confirmedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  /** Chỉ cho phép hủy khi đơn đang ở PENDING_CONFIRMATION (mục 5.1). */
  canCancel: boolean;
  items: OrderItemDto[];
  payment: OrderPaymentSummaryDto | null;
  statusHistory: OrderStatusHistoryDto[];
};

/**
 * Thông tin thanh toán trả cho trang QR/chi tiết đơn (T06.1).
 * `qrCodeUrl` là ảnh VietQR đã sinh từ snapshot của đơn — không đổi khi ADMIN sửa cấu hình.
 */
export type OrderPaymentDto = OrderPaymentSummaryDto & {
  orderId: string;
  orderCode: string;
  orderStatus: OrderStatusCode;
};
