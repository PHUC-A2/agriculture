import { Suspense, type ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/common";
import { AccountSidebar } from "@/components/user";

/**
 * Khung layout khu vực tài khoản USER (`/account/*`, `/checkout`):
 * Header + sidebar tài khoản (drawer trên mobile) + Footer.
 * Header/Footer đọc `website_settings` nên được bọc `<Suspense>` (Cache Components).
 */
export default function UserLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Suspense
        fallback={<div aria-hidden="true" className="h-[70px] w-full border-b border-border bg-surface" />}
      >
        <SiteHeader />
      </Suspense>
      <AccountSidebar>{children}</AccountSidebar>
      <Suspense fallback={<div aria-hidden="true" className="h-80 w-full border-t border-border bg-surface" />}>
        <SiteFooter />
      </Suspense>
    </div>
  );
}
