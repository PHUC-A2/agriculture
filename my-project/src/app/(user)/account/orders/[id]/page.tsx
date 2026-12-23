import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { getCurrentUser } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { getOrderDetail } from "@/services/order.service";
import { Skeleton } from "@/components/ui";
import { OrderDetailView, OrderNotFound } from "@/components/orders";

export const metadata: Metadata = {
  title: "Chi tiết đơn hàng",
  description: "Xem trạng thái, sản phẩm và thông tin thanh toán của đơn hàng.",
};

export interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

/** T06.1–T06.3 — Chi tiết đơn hàng phía USER (UC13–UC15). */
export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderDetailContent params={params} />
    </Suspense>
  );
}

async function OrderDetailContent({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.user.orderDetail(id))}`);
  }

  try {
    const order = await getOrderDetail(user.id, id);
    return <OrderDetailView order={order} />;
  } catch (error) {
    // Đơn không tồn tại hoặc không thuộc người dùng hiện tại (BR-13) → hiển thị trạng thái rỗng.
    if (error instanceof ServiceError && error.status === 404) {
      return <OrderNotFound />;
    }
    throw error;
  }
}

function OrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-7 w-56" />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Skeleton variant="rounded" className="h-56 w-full" />
          <Skeleton variant="rounded" className="h-40 w-full" />
        </div>
        <div className="space-y-6">
          <Skeleton variant="rounded" className="h-40 w-full" />
          <Skeleton variant="rounded" className="h-56 w-full" />
        </div>
      </div>
    </div>
  );
}
