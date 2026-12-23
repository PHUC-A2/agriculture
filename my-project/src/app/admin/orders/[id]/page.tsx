import { Suspense } from "react";
import type { Metadata } from "next";
import { OrderDetailAdmin } from "@/components/admin/order-detail-admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Chi tiết đơn hàng",
};

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

/** Trang chi tiết đơn hàng (T09.1 — UC21), kèm thao tác trạng thái và xác nhận thanh toán. */
export default function AdminOrderDetailPage({ params }: AdminOrderDetailPageProps) {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <OrderDetailContent params={params} />
    </Suspense>
  );
}

async function OrderDetailContent({ params }: AdminOrderDetailPageProps) {
  const { id } = await params;
  await requireAdminPage(ROUTES.admin.orderDetail(id));
  return <OrderDetailAdmin orderId={id} />;
}
