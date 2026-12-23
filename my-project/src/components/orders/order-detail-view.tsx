import Link from "next/link";
import { ArrowLeft, ClipboardList, MapPin, Truck } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/constants/statuses";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { OrderDetailDto } from "@/models/order.model";
import { Badge, Card, CardContent, CardHeader, CardTitle, StatusBadge } from "@/components/ui";
import { ProductImage } from "@/components/products/product-image";
import { PaymentQrCard } from "@/components/checkout/payment-qr-card";
import { CancelOrderButton } from "./cancel-order-button";
import { OrderStatusTimeline } from "./order-status-timeline";

export interface OrderDetailViewProps {
  order: OrderDetailDto;
}

/** Chi tiết đơn hàng phía USER (T06.1–T06.3 — UC13–UC15): thông tin, QR, timeline và hủy đơn. */
export function OrderDetailView({ order }: OrderDetailViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href={ROUTES.user.orders}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:text-primary-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Danh sách đơn hàng
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
              <ClipboardList className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
              Đơn hàng {order.orderCode}
            </h1>
            <p className="mt-1 text-sm text-text-tertiary">
              Đặt ngày {formatDateTime(order.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge kind="order" code={order.status} />
            {order.canCancel && <CancelOrderButton orderId={order.id} />}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sản phẩm trong đơn</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 divide-y divide-border">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <ProductImage
                    src={item.productImage}
                    alt={item.productName}
                    className="h-16 w-16 shrink-0 rounded-md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-text-primary">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-text-tertiary">
                      {item.quantity} × {formatCurrency(item.unitPrice)} / {item.unit}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-primary-700">
                    {formatCurrency(item.subtotal)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Thông tin nhận hàng</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-text-tertiary" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-medium text-text-primary">{order.recipientName}</p>
                  <p className="text-text-secondary">{order.recipientPhone}</p>
                  <p className="mt-0.5 text-text-tertiary">{order.shippingAddress}</p>
                </div>
              </div>
              {order.note && (
                <div className="rounded-md bg-surface-secondary px-3 py-2 text-sm text-text-secondary">
                  <span className="font-medium text-text-primary">Ghi chú: </span>
                  {order.note}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Trạng thái đơn hàng</CardTitle>
            </CardHeader>
            <CardContent className="mt-4">
              <OrderStatusTimeline history={order.statusHistory} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tổng kết đơn hàng</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Tạm tính</span>
                <span className="font-medium text-text-primary">{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Phí vận chuyển</span>
                <span className="font-medium text-text-primary">
                  {order.shippingFee === 0 ? "Miễn phí" : formatCurrency(order.shippingFee)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="text-sm text-text-secondary">Tổng cộng</span>
                <span className="text-lg font-semibold text-primary-700">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </CardContent>
          </Card>

          {order.payment && order.paymentMethod === "QR" ? (
            <PaymentQrCard payment={order.payment} />
          ) : (
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3">
                <CardTitle>Thanh toán</CardTitle>
                {order.payment && (
                  <Badge variant={order.payment.status === "PAID" ? "success" : "warning"} dot>
                    {PAYMENT_STATUS_LABELS[order.payment.status]}
                  </Badge>
                )}
              </CardHeader>
              <CardContent className="mt-4">
                <div className="flex items-start gap-3 text-sm">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-text-tertiary" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-text-primary">
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                    </p>
                    {order.paymentMethod === "COD" && (
                      <p className="mt-0.5 text-text-secondary">
                        Bạn sẽ thanh toán bằng tiền mặt cho người giao hàng khi nhận được hàng.
                        Trạng thái “Chờ thanh toán” nghĩa là đơn chưa được thu tiền.
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
