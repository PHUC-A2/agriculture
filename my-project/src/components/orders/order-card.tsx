import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { PAYMENT_METHOD_LABELS } from "@/constants/statuses";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { OrderSummaryDto } from "@/models/order.model";
import { Card, StatusBadge } from "@/components/ui";
import { ProductImage } from "@/components/products/product-image";

export interface OrderCardProps {
  order: OrderSummaryDto;
}

/** Thẻ tóm tắt một đơn hàng trong danh sách `/account/orders` (T06.3 — UC15). */
export function OrderCard({ order }: OrderCardProps) {
  const otherCount = Math.max(0, order.itemCount - 1);

  return (
    <Card variant="interactive" padding="none" className="overflow-hidden">
      <Link href={ROUTES.user.orderDetail(order.id)} className="block p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-text-primary">Đơn hàng {order.orderCode}</p>
            <p className="mt-0.5 text-xs text-text-tertiary">{formatDateTime(order.createdAt)}</p>
          </div>
          <StatusBadge kind="order" code={order.status} />
        </div>

        <div className="mt-4 flex items-center gap-3">
          <ProductImage
            src={order.firstItemImage}
            alt={order.firstItemName ?? "Sản phẩm"}
            className="h-16 w-16 shrink-0 rounded-md"
          />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-sm font-medium text-text-primary">
              {order.firstItemName ?? "Đơn hàng"}
            </p>
            {otherCount > 0 && (
              <p className="text-xs text-text-tertiary">và {otherCount} sản phẩm khác</p>
            )}
            <p className="mt-1 text-xs text-text-tertiary">
              {PAYMENT_METHOD_LABELS[order.paymentMethod]} · {order.totalQuantity} sản phẩm
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs text-text-tertiary">Tổng tiền</p>
            <p className="font-semibold text-primary-700">{formatCurrency(order.totalAmount)}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-end gap-1 text-sm font-medium text-primary-700">
          Xem chi tiết
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </div>
      </Link>
    </Card>
  );
}
