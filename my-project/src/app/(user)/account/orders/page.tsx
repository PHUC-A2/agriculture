import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardList, PackageSearch, ShoppingBag } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { getCurrentUser } from "@/lib/auth";
import { flattenSearchParams } from "@/lib/validation";
import { listOrders } from "@/services/order.service";
import { orderListQuerySchema, type OrderListQueryInput } from "@/validators/order.schema";
import { Card, EmptyState, Skeleton } from "@/components/ui";
import { OrderCard, OrderPagination, OrderStatusFilter } from "@/components/orders";

export const metadata: Metadata = {
  title: "Đơn hàng của tôi",
  description: "Theo dõi trạng thái và lịch sử mua hàng của bạn.",
};

const PRIMARY_LINK =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-600 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";

const DEFAULT_QUERY: OrderListQueryInput = { page: 1, pageSize: 12, status: undefined };

export interface OrdersPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** T06.3 — Danh sách đơn hàng của người dùng (UC15). */
export default function OrdersPage({ searchParams }: OrdersPageProps) {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OrdersContent({ searchParams }: OrdersPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.user.orders)}`);
  }

  const raw = flattenSearchParams(await searchParams);
  const parsed = orderListQuerySchema.safeParse(raw);
  const query = parsed.success ? parsed.data : DEFAULT_QUERY;

  const { items, pagination } = await listOrders(user.id, query);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <ClipboardList className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Đơn hàng của tôi
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Theo dõi trạng thái và lịch sử mua hàng của bạn.
        </p>
      </div>

      <OrderStatusFilter current={query.status} />

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PackageSearch className="h-7 w-7" aria-hidden="true" />}
            title={query.status ? "Không có đơn hàng ở trạng thái này" : "Bạn chưa có đơn hàng nào"}
            description={
              query.status
                ? "Hãy chọn trạng thái khác để xem các đơn hàng khác của bạn."
                : "Bắt đầu khám phá nông sản địa phương và đặt đơn hàng đầu tiên nhé!"
            }
            action={
              <Link href={ROUTES.public.products} className={PRIMARY_LINK}>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Xem sản phẩm
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4">
            {items.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
          <div className="flex justify-center">
            <OrderPagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              status={query.status}
            />
          </div>
        </>
      )}
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-7 w-48" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} variant="rounded" className="h-9 w-24" />
        ))}
      </div>
      <div className="grid gap-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} variant="rounded" className="h-36 w-full" />
        ))}
      </div>
    </div>
  );
}
