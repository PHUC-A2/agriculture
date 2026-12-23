import { INVENTORY_CHANGE_TYPE_LABELS } from "@/constants/statuses";
import type { OrderStatusCode, ProductStatusCode } from "@/constants/statuses";
import type { ProductCategoryDto } from "@/models/catalog.model";
import type { OrderSummaryDto } from "@/models/order.model";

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
