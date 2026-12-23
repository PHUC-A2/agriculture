"use client";

import Link from "next/link";
import { CreditCard, RotateCcw, ShoppingBag, ShoppingCart } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { formatCurrency } from "@/lib/utils";
import { Drawer, Button, EmptyState, Skeleton } from "@/components/ui";
import { CartItemRow } from "./cart-item-row";
import { useCart } from "./cart-context";

const PRIMARY_LINK =
  "inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-primary-600 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";
const SECONDARY_LINK =
  "inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md border border-border-strong px-4 text-sm font-medium text-text-primary transition-colors duration-150 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";

/**
 * Cart Drawer trượt — gắn trong `<CartProvider>` ở cả Public Layout và User Layout.
 * Đọc trạng thái giỏ hàng từ ngữ cảnh nên không cần truyền props.
 */
export function CartDrawerMount() {
  const { cart, isLoading, error, isAuthenticated, drawerOpen, closeDrawer, refresh } = useCart();

  const checkoutHref = isAuthenticated
    ? ROUTES.user.checkout
    : `${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.user.checkout)}`;

  const hasItems = cart.items.length > 0;

  return (
    <Drawer
      open={drawerOpen}
      onClose={closeDrawer}
      title="Giỏ hàng của bạn"
      side="right"
      width="lg"
      footer={
        hasItems ? (
          <div className="w-full space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">Tạm tính</span>
              <span className="text-base font-semibold text-primary-700">
                {formatCurrency(cart.subtotal)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link href={ROUTES.public.cart} onClick={closeDrawer} className={SECONDARY_LINK}>
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                Xem giỏ hàng
              </Link>
              <Link href={checkoutHref} onClick={closeDrawer} className={PRIMARY_LINK}>
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                Thanh toán
              </Link>
            </div>
          </div>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="divide-y divide-border">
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
        </div>
      ) : error ? (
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
      ) : !hasItems ? (
        <EmptyState
          icon={<ShoppingCart className="h-7 w-7" aria-hidden="true" />}
          title="Giỏ hàng đang trống"
          description="Khám phá nông sản địa phương và thêm vào giỏ để tiếp tục."
          action={
            <Link href={ROUTES.public.products} onClick={closeDrawer} className={PRIMARY_LINK}>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Xem sản phẩm
            </Link>
          }
        />
      ) : (
        <div className="divide-y divide-border">
          {cart.items.map((item) => (
            <CartItemRow key={item.id} item={item} onNavigate={closeDrawer} />
          ))}
        </div>
      )}
    </Drawer>
  );
}
