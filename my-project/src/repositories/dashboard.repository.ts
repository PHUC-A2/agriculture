import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: các truy vấn thống kê cho Dashboard quản trị (T08.1 — UC18).
 * Doanh thu chỉ tính từ các khoản thanh toán đã ở trạng thái PAID.
 */

export function countProducts(): Promise<number> {
  return prisma.product.count();
}

export function countCategories(): Promise<number> {
  return prisma.category.count();
}

/** Khách hàng = tài khoản có vai trò USER. */
export function countCustomers(): Promise<number> {
  return prisma.user.count({ where: { role: "USER" } });
}

export function countAllOrders(): Promise<number> {
  return prisma.order.count();
}

/** Tổng doanh thu đã thu (chỉ tính khoản đã thanh toán). */
export async function sumPaidRevenue(): Promise<bigint> {
  const result = await prisma.payment.aggregate({
    where: { status: "PAID" },
    _sum: { amount: true },
  });
  return result._sum.amount ?? BigInt(0);
}

export type PaidPaymentRow = { amount: bigint; paidAt: Date | null };

/** Các khoản đã thanh toán kể từ một mốc thời gian (dùng để dựng biểu đồ doanh thu). */
export function listPaidPaymentsSince(since: Date): Promise<PaidPaymentRow[]> {
  return prisma.payment.findMany({
    where: { status: "PAID", paidAt: { gte: since } },
    select: { amount: true, paidAt: true },
  });
}

const DASHBOARD_LOG_INCLUDE = {
  user: { select: { fullName: true } },
} satisfies Prisma.SystemLogInclude;

export type DashboardLogRecord = Prisma.SystemLogGetPayload<{
  include: typeof DASHBOARD_LOG_INCLUDE;
}>;

/** Nhật ký hệ thống gần đây cho dashboard. */
export function listRecentSystemLogs(limit: number): Promise<DashboardLogRecord[]> {
  return prisma.systemLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: DASHBOARD_LOG_INCLUDE,
  });
}
