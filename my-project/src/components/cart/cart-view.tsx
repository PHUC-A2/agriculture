"use client";

import Link from "next/link";
import { CreditCard, RotateCcw, ShoppingBag, ShoppingCart } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { formatCurrency } from "@/lib/utils";
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Skeleton } from "@/components/ui";
import { CartItemRow } from "./cart-item-row";
import { useCart } from "./cart-context";

const PRIMARY_LINK =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary-600 px-5 text-base font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";

/** Nội dung trang `/cart` — dùng chung ngữ cảnh giỏ hàng với Cart Drawer. */
export function CartView() {
  const { cart, isLoading, error, isAuthenticated, refresh } = useCart();

  const checkoutHref = isAuthenticated
    ? ROUTES.user.checkout
    : `${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.user.checkout)}`;

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardContent className="mt-0 divide-y divide-border">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex gap-3 py-3">
                <Skeleton variant="rounded" className="h-20 w-20" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-8 w-28" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Skeleton variant="rounded" className="h-56 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <EmptyState
          title="Không thể tải giỏ hàng"
          description={error}
          action={
            <Button
              variant="secondary"
              onClick={() => void refresh()}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Thử lại
            </Button>
          }
        />
      </Card>
    );
  }

  if (cart.items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<ShoppingCart className="h-7 w-7" aria-hidden="true" />}
          title="Giỏ hàng đang trống"
          description="Bạn chưa có sản phẩm nào trong giỏ. Hãy khám phá nông sản địa phương nhé!"
          action={
            <Link href={ROUTES.public.products} className={PRIMARY_LINK}>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Xem sản phẩm
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader>
          <CardTitle>Giỏ hàng ({cart.totalQuantity} sản phẩm)</CardTitle>
        </CardHeader>
        <CardContent className="mt-3 divide-y divide-border">
          {cart.items.map((item) => (
            <CartItemRow key={item.id} item={item} />
          ))}
        </CardContent>
      </Card>

      <Card className="h-fit lg:sticky lg:top-[86px]">
        <CardHeader>
          <CardTitle>Tóm tắt đơn hàng</CardTitle>
        </CardHeader>
        <CardContent className="mt-3 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Số dòng sản phẩm</span>
            <span className="font-medium text-text-primary">{cart.totalItems}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Tạm tính</span>
            <span className="font-medium text-text-primary">{formatCurrency(cart.subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Phí vận chuyển</span>
            <span className="font-medium text-text-primary">Miễn phí</span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm text-text-secondary">Tổng cộng</span>
            <span className="text-lg font-semibold text-primary-700">
              {formatCurrency(cart.subtotal)}
            </span>
          </div>

          <Link href={checkoutHref} className={PRIMARY_LINK}>
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Tiến hành đặt hàng
          </Link>
          <Link
            href={ROUTES.public.products}
            className="flex items-center justify-center gap-2 text-sm font-medium text-primary-700 hover:text-primary-800"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Tiếp tục mua sắm
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
