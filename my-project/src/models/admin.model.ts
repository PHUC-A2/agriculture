import { INVENTORY_CHANGE_TYPE_LABELS } from "@/constants/statuses";
import type {
  OrderStatusCode,
  PaymentMethodCode,
  PaymentStatusCode,
  ProductStatusCode,
  UserStatusCode,
} from "@/constants/statuses";
import type { ProductCategoryDto } from "@/models/catalog.model";
import type { OrderItemDto, OrderSummaryDto } from "@/models/order.model";

/**
 * DTO nghiệp vụ cho khu vực quản trị (T08 — UC18–UC20).
 * Tuyệt đối không trả ra hash/token; `price`/doanh thu chuyển từ BigInt sang number.
 */

export type InventoryChangeTypeCode = keyof typeof INVENTORY_CHANGE_TYPE_LABELS;

/** Danh mục nhìn từ màn hình quản trị (kèm số sản phẩm và trạng thái hiển thị). */
export type AdminCategoryDto = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminProductImageDto = {
  id: string;
  imageUrl: string;
  sortOrder: number;
};

/** Bản ghi sản phẩm đầy đủ cho màn hình thêm/sửa của quản trị. */
export type AdminProductDto = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  category: ProductCategoryDto | null;
  shortDescription: string | null;
  description: string | null;
  price: number;
  unit: string;
  stockQuantity: number;
  origin: string | null;
  specifications: string | null;
  thumbnailUrl: string | null;
  isFeatured: boolean;
  status: ProductStatusCode;
  images: AdminProductImageDto[];
  createdAt: string;
  updatedAt: string;
};

/** Dòng sản phẩm rút gọn cho bảng danh sách quản trị. */
export type AdminProductListItemDto = {
  id: string;
  name: string;
  slug: string;
  thumbnailUrl: string | null;
  price: number;
  unit: string;
  stockQuantity: number;
  status: ProductStatusCode;
  isFeatured: boolean;
  category: ProductCategoryDto | null;
  updatedAt: string;
};

/** Nhật ký hệ thống hiển thị trên dashboard. */
export type AdminSystemLogDto = {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  description: string | null;
  userName: string | null;
  createdAt: string;
};

export type DashboardRevenuePointDto = {
  /** Ngày dạng ISO (yyyy-mm-dd) dùng làm khóa. */
  date: string;
  /** Nhãn hiển thị ngắn (dd/mm). */
  label: string;
  revenue: number;
};

/** T08.1 — Dữ liệu tổng quan dashboard quản trị (UC18). */
export type DashboardOverviewDto = {
  totals: {
    products: number;
    categories: number;
    customers: number;
    orders: number;
  };
  ordersByStatus: Record<OrderStatusCode, number>;
  /** Tổng doanh thu chỉ tính các đơn đã thanh toán (payments.status = PAID). */
  revenue: number;
  revenueSeries: DashboardRevenuePointDto[];
  recentOrders: OrderSummaryDto[];
  recentLogs: AdminSystemLogDto[];
};

/** T08.4 — Một bản ghi lịch sử thay đổi tồn kho. */
export type InventoryHistoryDto = {
  id: string;
  changeType: InventoryChangeTypeCode;
  quantityBefore: number;
  quantityChange: number;
  quantityAfter: number;
  note: string | null;
  orderCode: string | null;
  changedByName: string | null;
  createdAt: string;
};

// ---------------------------------------------------------------------------
// T09 — Quản trị đơn hàng, thanh toán & khách hàng (UC21–UC23)
// ---------------------------------------------------------------------------

/** Khách hàng hiển thị kèm đơn hàng. */
export type AdminOrderCustomerDto = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
};

export type AdminOrderStatusHistoryDto = {
  id: string;
  oldStatus: string | null;
  newStatus: OrderStatusCode;
  note: string | null;
  changedByName: string | null;
  createdAt: string;
};

export type AdminPaymentHistoryDto = {
  id: string;
  oldStatus: string | null;
  newStatus: PaymentStatusCode;
  action: string;
  amount: number | null;
  bankReference: string | null;
  note: string | null;
  changedByName: string | null;
  createdAt: string;
};

/** Thông tin thanh toán của đơn nhìn từ quản trị (kèm snapshot ngân hàng + lịch sử xác nhận). */
export type AdminOrderPaymentDto = {
  id: string;
  paymentMethod: PaymentMethodCode;
  status: PaymentStatusCode;
  amount: number;
  transferContent: string;
  qrCodeUrl: string | null;
  bankReference: string | null;
  paidAt: string | null;
  confirmedByName: string | null;
  bankCode: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  histories: AdminPaymentHistoryDto[];
};

export type AdminOrderListItemDto = {
  id: string;
  orderCode: string;
  status: OrderStatusCode;
  paymentMethod: PaymentMethodCode;
  paymentStatus: PaymentStatusCode | null;
  totalAmount: number;
  itemCount: number;
  totalQuantity: number;
  createdAt: string;
  customer: AdminOrderCustomerDto | null;
  firstItemName: string | null;
  firstItemImage: string | null;
};

export type AdminOrderDetailDto = {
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
  customer: AdminOrderCustomerDto | null;
  items: OrderItemDto[];
  payment: AdminOrderPaymentDto | null;
  statusHistory: AdminOrderStatusHistoryDto[];
  /** Danh sách trạng thái mà ADMIN được phép chuyển tới (đã kiểm tra ở server). */
  allowedTransitions: OrderStatusCode[];
  canCancel: boolean;
};

export type AdminPaymentListItemDto = {
  id: string;
  orderId: string;
  orderCode: string;
  orderStatus: OrderStatusCode;
  customerName: string | null;
  paymentMethod: PaymentMethodCode;
  amount: number;
  status: PaymentStatusCode;
  transferContent: string;
  bankReference: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type AdminCustomerListItemDto = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  status: UserStatusCode;
  emailVerified: boolean;
  orderCount: number;
  lastLoginAt: string | null;
  createdAt: string;
};

export type AdminCustomerDetailDto = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  status: UserStatusCode;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  orderStats: {
    total: number;
    byStatus: Record<OrderStatusCode, number>;
    totalSpent: number;
  };
  recentOrders: OrderSummaryDto[];
};

// ---------------------------------------------------------------------------
// T10 — Cấu hình hệ thống (UC24–UC26)
// ---------------------------------------------------------------------------

/** Cấu hình website đọc/ghi ở khu vực quản trị (kèm người cập nhật gần nhất). */
export type AdminWebsiteSettingsDto = {
  siteName: string;
  siteLogo: string | null;
  siteDescription: string | null;
  homeBanner: string | null;
  aboutContent: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  contactAddress: string | null;
  footerContent: string | null;
};

/** Cấu hình thanh toán (ngân hàng nhận tiền + QR) — KHÔNG lộ ra Frontend công khai. */
export type AdminPaymentSettingsDto = {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferPrefix: string;
  qrEnabled: boolean;
  updatedAt: string;
};
