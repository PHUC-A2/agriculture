import type { OrderStatusCode } from "@/constants/statuses";
import type { AuthUserDto } from "@/models/auth.model";
import type { OrderSummaryDto } from "@/models/order.model";

/**
 * DTO nghiệp vụ cho khu vực tài khoản USER (T07 — UC16, UC17).
 * Phục vụ trang tổng quan và danh sách phiên thiết bị (không bao giờ lộ token/hash).
 */

/** Phiên đăng nhập hiển thị cho người dùng — KHÔNG chứa `refreshTokenHash`. */
export type SessionDto = {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  /** Phiên đang dùng để xem trang (dựa theo Access Token hiện tại). */
  isCurrent: boolean;
};

/** T07.1 — Dữ liệu tổng quan tài khoản: hồ sơ + thống kê đơn + đơn gần đây. */
export type AccountOverviewDto = {
  user: AuthUserDto;
  orderStats: {
    total: number;
    byStatus: Record<OrderStatusCode, number>;
  };
  recentOrders: OrderSummaryDto[];
};
