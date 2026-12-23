import { io } from "next/cache";
import { ORDER_STATUS_LABELS, type OrderStatusCode } from "@/constants/statuses";
import type { AdminSystemLogDto, DashboardOverviewDto, DashboardRevenuePointDto } from "@/models/admin.model";
import {
  countAllOrders,
  countCategories,
  countCustomers,
  countProducts,
  listPaidPaymentsSince,
  listRecentSystemLogs,
  sumPaidRevenue,
} from "@/repositories/dashboard.repository";
import { countAllOrdersByStatus, listRecentOrders } from "@/repositories/order.repository";
import { toOrderSummaryDto } from "@/services/order.service";

/**
 * Service nghiệp vụ Dashboard quản trị (T08.1 — UC18).
 * Doanh thu CHỈ tính các khoản thanh toán đã ở trạng thái PAID.
 */

const RECENT_ORDER_LIMIT = 5;
const RECENT_LOG_LIMIT = 8;
const REVENUE_SERIES_DAYS = 14;

const ORDER_STATUS_CODES = Object.keys(ORDER_STATUS_LABELS) as OrderStatusCode[];

/** Khóa ngày theo giờ địa phương dạng `yyyy-mm-dd`. */
function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Dựng khung biểu đồ doanh thu N ngày gần nhất và cộng dồn doanh thu theo ngày. */
function buildRevenueSeries(payments: { amount: bigint; paidAt: Date | null }[]): DashboardRevenuePointDto[] {
  const today = new Date();
  const points: DashboardRevenuePointDto[] = [];
  const buckets = new Map<string, number>();

  for (let offset = REVENUE_SERIES_DAYS - 1; offset >= 0; offset -= 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = toDateKey(day);
    buckets.set(key, 0);
    points.push({
      date: key,
      label: `${String(day.getDate()).padStart(2, "0")}/${String(day.getMonth() + 1).padStart(2, "0")}`,
      revenue: 0,
    });
  }

  for (const payment of payments) {
    if (!payment.paidAt) continue;
    const key = toDateKey(payment.paidAt);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + Number(payment.amount));
    }
  }

  return points.map((point) => ({ ...point, revenue: buckets.get(point.date) ?? 0 }));
}

/** T08.1 — Dữ liệu tổng quan cho dashboard quản trị. */
export async function getDashboardOverview(): Promise<DashboardOverviewDto> {
  await io();
  const seriesStart = new Date();
  seriesStart.setHours(0, 0, 0, 0);
  seriesStart.setDate(seriesStart.getDate() - (REVENUE_SERIES_DAYS - 1));

  const [
    products,
    categories,
    customers,
    orders,
    statusMap,
    revenue,
    payments,
    recentOrders,
    recentLogs,
  ] = await Promise.all([
    countProducts(),
    countCategories(),
    countCustomers(),
    countAllOrders(),
    countAllOrdersByStatus(),
    sumPaidRevenue(),
    listPaidPaymentsSince(seriesStart),
    listRecentOrders(RECENT_ORDER_LIMIT),
    listRecentSystemLogs(RECENT_LOG_LIMIT),
  ]);

  const ordersByStatus = ORDER_STATUS_CODES.reduce(
    (accumulator, code) => {
      accumulator[code] = statusMap.get(code) ?? 0;
      return accumulator;
    },
    {} as Record<OrderStatusCode, number>,
  );

  const logs: AdminSystemLogDto[] = recentLogs.map((log) => ({
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    description: log.description,
    userName: log.user?.fullName ?? null,
    createdAt: log.createdAt.toISOString(),
  }));

  return {
    totals: { products, categories, customers, orders },
    ordersByStatus,
    revenue: Number(revenue),
    revenueSeries: buildRevenueSeries(payments),
    recentOrders: recentOrders.map(toOrderSummaryDto),
    recentLogs: logs,
  };
}
