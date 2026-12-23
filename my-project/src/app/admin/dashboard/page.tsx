import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin";
import { Card, Skeleton } from "@/components/ui";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { getDashboardOverview } from "@/services/admin-dashboard.service";

export const metadata: Metadata = {
  title: "Tổng quan quản trị",
};

/**
 * Dashboard quản trị (T08.1 — UC18).
 * Số liệu, doanh thu (chỉ tính đơn đã thanh toán), đơn hàng và nhật ký gần đây.
 */
export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await requireAdminPage(ROUTES.admin.dashboard);
  const overview = await getDashboardOverview();
  return <AdminDashboard overview={overview} />;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-7 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="mt-3 h-8 w-1/3" />
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-4 h-48 w-full" variant="rounded" />
        </Card>
        <Card>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-4 h-48 w-full" variant="rounded" />
        </Card>
      </div>
    </div>
  );
}
