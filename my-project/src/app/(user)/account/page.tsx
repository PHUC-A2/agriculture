import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  KeyRound,
  LayoutDashboard,
  MapPin,
  PackageSearch,
  Pencil,
  Settings,
  ShieldCheck,
  ShoppingBag,
  UserCircle,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { ORDER_STATUS_LABELS, type OrderStatusCode } from "@/constants/statuses";
import { getCurrentUser } from "@/lib/auth";
import { getAccountOverview } from "@/services/account.service";
import type { AccountOverviewDto } from "@/models/account.model";
import { Avatar, Card, EmptyState, Skeleton } from "@/components/ui";
import { OrderCard } from "@/components/orders";

export const metadata: Metadata = {
  title: "Tài khoản của tôi",
  description: "Thông tin tài khoản, đơn hàng và lối vào nhanh các chức năng.",
};

const QUICK_LINKS = [
  { key: "profile", label: "Hồ sơ cá nhân", href: ROUTES.user.profile, icon: UserCircle },
  { key: "orders", label: "Đơn hàng của tôi", href: ROUTES.user.orders, icon: ClipboardList },
  { key: "addresses", label: "Sổ địa chỉ", href: ROUTES.user.addresses, icon: MapPin },
  { key: "settings", label: "Cài đặt bảo mật", href: ROUTES.user.settings, icon: KeyRound },
];

const STATUS_ORDER: OrderStatusCode[] = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPING",
  "DELIVERED",
  "CANCELLED",
  "DELIVERY_FAILED",
];

/** T07.1 — Trang tổng quan tài khoản USER (UC16, UC17). */
export default function AccountPage() {
  return (
    <Suspense fallback={<AccountOverviewSkeleton />}>
      <AccountOverviewContent />
    </Suspense>
  );
}

async function AccountOverviewContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.user.account)}`);
  }

  const overview = await getAccountOverview(user.id);
  return <AccountOverview overview={overview} />;
}

function AccountOverview({ overview }: { overview: AccountOverviewDto }) {
  const { user, orderStats, recentOrders } = overview;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <LayoutDashboard className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Tài khoản của tôi
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Quản lý thông tin cá nhân, theo dõi đơn hàng và truy cập nhanh các chức năng.
        </p>
      </div>

      <Card className="flex flex-wrap items-center gap-4">
        <Avatar src={user.avatarUrl} name={user.fullName} size="xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-text-primary">{user.fullName}</p>
          <p className="truncate text-sm text-text-tertiary">{user.email}</p>
          <p className="mt-0.5 text-sm text-text-tertiary">
            Số điện thoại: {user.phone ?? "Chưa cập nhật"}
          </p>
        </div>
        <Link
          href={ROUTES.user.profile}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border-strong px-4 text-sm font-medium text-text-primary transition-colors duration-150 hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Chỉnh sửa hồ sơ
        </Link>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_LINKS.map((link) => (
          <Link key={link.key} href={link.href} className="block">
            <Card variant="interactive" className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                <link.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-text-primary">{link.label}</span>
            </Card>
          </Link>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary">
          <ClipboardList className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
          Đơn hàng theo trạng thái
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <Card variant="statistic" className="flex flex-col gap-1">
            <p className="text-sm text-text-tertiary">Tổng số đơn</p>
            <p className="text-2xl font-semibold text-text-primary">{orderStats.total}</p>
          </Card>
          {STATUS_ORDER.map((code) => (
            <Card key={code} variant="statistic" className="flex flex-col gap-1">
              <p className="text-sm text-text-tertiary">{ORDER_STATUS_LABELS[code]}</p>
              <p className="text-2xl font-semibold text-text-primary">{orderStats.byStatus[code]}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary">
            <ClipboardList className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
            Đơn hàng gần đây
          </h2>
          {recentOrders.length > 0 && (
            <Link
              href={ROUTES.user.orders}
              className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:text-primary-800"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              Xem tất cả
            </Link>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <Card>
            <EmptyState
              icon={<PackageSearch className="h-7 w-7" aria-hidden="true" />}
              title="Bạn chưa có đơn hàng nào"
              description="Bắt đầu khám phá nông sản địa phương và đặt đơn hàng đầu tiên nhé!"
              action={
                <Link
                  href={ROUTES.public.products}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-600 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  Xem sản phẩm
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-4">
            {recentOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </section>

      <Card className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-text-primary">Bảo mật tài khoản</p>
          <p className="mt-0.5 text-sm text-text-tertiary">
            Đổi mật khẩu định kỳ và kiểm tra các phiên đăng nhập để bảo vệ tài khoản của bạn.
          </p>
        </div>
        <Link
          href={ROUTES.user.settings}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-border-strong px-3 text-sm font-medium text-text-primary transition-colors duration-150 hover:bg-surface-secondary"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
          Quản lý
        </Link>
      </Card>
    </div>
  );
}

function AccountOverviewSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-7 w-52" />
      <Skeleton variant="rounded" className="h-24 w-full" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} variant="rounded" className="h-16 w-full" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} variant="rounded" className="h-20 w-full" />
        ))}
      </div>
      <Skeleton variant="rounded" className="h-36 w-full" />
    </div>
  );
}
