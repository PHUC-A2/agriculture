import { Suspense } from "react";
import type { Metadata } from "next";
import { OrderManager } from "@/components/admin/order-manager";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Quản lý đơn hàng",
};

/** Trang quản lý đơn hàng (T09.1 — UC21). */
export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <OrdersContent />
    </Suspense>
  );
}

async function OrdersContent() {
  await requireAdminPage(ROUTES.admin.orders);
  return <OrderManager />;
}
