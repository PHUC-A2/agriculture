import { Suspense, type ReactNode } from "react";
import { CartDrawerMount, CartProvider } from "@/components/cart";
import { SiteFooter, SiteHeader } from "@/components/common";

/**
 * Khung layout công khai: Header (logo – nav – tìm kiếm/giỏ hàng/tài khoản) + Footer.
 * Header/Footer đọc dữ liệu từ `website_settings` nên được bọc `<Suspense>` để
 * phần khung trang vẫn prerender được (Cache Components / Instant Navigation).
 * `CartProvider` cung cấp giỏ hàng dùng chung (badge header + Cart Drawer) — T05.1.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col bg-background">
        <Suspense
          fallback={<div aria-hidden="true" className="h-[70px] w-full border-b border-border bg-surface" />}
        >
          <SiteHeader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Suspense fallback={<div aria-hidden="true" className="h-80 w-full border-t border-border bg-surface" />}>
          <SiteFooter />
        </Suspense>
      </div>
      <CartDrawerMount />
    </CartProvider>
  );
}
