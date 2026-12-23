import Link from "next/link";
import {
  ArrowRight,
  FolderTree,
  LayoutDashboard,
  Package,
  Receipt,
  ScrollText,
  TrendingUp,
  Users,
} from "lucide-react";
import { ORDER_STATUS_LABELS, type OrderStatusCode } from "@/constants/statuses";
import { ROUTES } from "@/constants/routes";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { DashboardOverviewDto } from "@/models/admin.model";
import { Card, EmptyState, StatusBadge } from "@/components/ui";

/**
 * Hiển thị tổng quan dashboard quản trị (T08.1 — UC18).
 * Component thuần trình bày (server-render) — nhận dữ liệu từ Service.
 */

const ORDER_STATUS_CODES = Object.keys(ORDER_STATUS_LABELS) as OrderStatusCode[];

export interface AdminDashboardProps {
  overview: DashboardOverviewDto;
}

export function AdminDashboard({ overview }: AdminDashboardProps) {
  const statCards = [
    {
      key: "products",
      label: "Sản phẩm",
      value: overview.totals.products,
      icon: Package,
      href: ROUTES.admin.products,
    },
    {
      key: "categories",
      label: "Danh mục",
      value: overview.totals.categories,
      icon: FolderTree,
      href: ROUTES.admin.categories,
    },
    {
      key: "customers",
      label: "Khách hàng",
      value: overview.totals.customers,
      icon: Users,
      href: ROUTES.admin.users,
    },
    {
      key: "orders",
      label: "Đơn hàng",
      value: overview.totals.orders,
      icon: Receipt,
      href: ROUTES.admin.orders,
    },
  ];

  const maxRevenue = Math.max(...overview.revenueSeries.map((point) => point.revenue), 1);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <LayoutDashboard className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Tổng quan quản trị
        </h2>
        <p className="mt-1 text-sm text-text-tertiary">
          Số liệu kinh doanh, doanh thu và hoạt động gần đây của cửa hàng.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <Link key={card.key} href={card.href} className="block">
            <Card variant="statistic" className="transition-shadow duration-150 hover:shadow-elevated">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-text-tertiary">{card.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-text-primary">{card.value}</p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                  <card.icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary-600" aria-hidden="true" />
              <h3 className="text-base font-semibold text-text-primary">Doanh thu đã thu</h3>
            </div>
            <p className="text-lg font-semibold text-success">{formatCurrency(overview.revenue)}</p>
          </div>
          <p className="mt-1 text-xs text-text-tertiary">
            Chỉ tính các đơn đã thanh toán trong 14 ngày gần nhất.
          </p>

          {overview.revenueSeries.length === 0 ? (
            <EmptyState title="Chưa có dữ liệu doanh thu" />
          ) : (
            <div className="mt-4 flex h-48 items-end gap-1.5">
              {overview.revenueSeries.map((point) => (
                <div key={point.date} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-40 w-full items-end">
                    <div
                      className="w-full rounded-t bg-primary-500/80 transition-all duration-200 hover:bg-primary-600"
                      style={{ height: `${Math.max((point.revenue / maxRevenue) * 100, point.revenue > 0 ? 4 : 0)}%` }}
                      title={`${point.label}: ${formatCurrency(point.revenue)}`}
                    />
                  </div>
                  <span className="text-[10px] text-text-tertiary">{point.label}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-base font-semibold text-text-primary">Đơn hàng theo trạng thái</h3>
          <ul className="mt-3 space-y-2">
            {ORDER_STATUS_CODES.map((code) => (
              <li key={code} className="flex items-center justify-between gap-3 text-sm">
                <StatusBadge code={code} kind="order" />
                <span className="font-medium text-text-primary">
                  {overview.ordersByStatus[code] ?? 0}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" padding="none">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h3 className="text-base font-semibold text-text-primary">Đơn hàng gần đây</h3>
            <Link
              href={ROUTES.admin.orders}
              className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              Xem tất cả
            </Link>
          </div>
          {overview.recentOrders.length === 0 ? (
            <EmptyState title="Chưa có đơn hàng nào" />
          ) : (
            <ul className="divide-y divide-border-light">
              {overview.recentOrders.map((order) => (
                <li key={order.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-primary">{order.orderCode}</p>
                    <p className="truncate text-xs text-text-tertiary">
                      {order.firstItemName ?? "Không có sản phẩm"} · {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                  <StatusBadge code={order.status} kind="order" />
                  <span className="w-28 text-right text-sm font-medium text-text-primary">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-primary-600" aria-hidden="true" />
            <h3 className="text-base font-semibold text-text-primary">Nhật ký gần đây</h3>
          </div>
          {overview.recentLogs.length === 0 ? (
            <EmptyState title="Chưa có nhật ký" />
          ) : (
            <ul className="mt-3 space-y-3">
              {overview.recentLogs.map((log) => (
                <li key={log.id} className="space-y-0.5">
                  <p className="text-sm text-text-secondary">{log.description ?? log.action}</p>
                  <p className="text-xs text-text-tertiary">
                    {log.userName ?? "Hệ thống"} · {formatDateTime(log.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
