"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { USER_NAV } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { Drawer } from "@/components/ui";

function isNavActive(pathname: string, href: string): boolean {
  if (href === ROUTES.user.account) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface UserNavProps {
  onNavigate?: () => void;
}

/**
 * Khung xương điều hướng giữ nguyên bố cục của `UserNav`.
 *
 * `UserNav` đọc `usePathname()`; với Cache Components, các route có dynamic params
 * (ví dụ `/account/orders/[id]`) chưa biết pathname lúc prerender nên hook sẽ suspend.
 * Fallback này giữ chỗ để phần khung trang vẫn prerender được và không gây nhảy layout.
 */
function UserNavFallback() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-1">
      {USER_NAV.map((item) => (
        <div key={item.key} className="h-11 rounded-md bg-surface-secondary" />
      ))}
    </div>
  );
}

/** Danh sách điều hướng khu vực tài khoản USER. */
export function UserNav({ onNavigate }: UserNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Điều hướng tài khoản" className="flex flex-col gap-1">
      {USER_NAV.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <Link
            key={item.key}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
              active
                ? "bg-primary-50 font-semibold text-primary-700"
                : "text-text-secondary hover:bg-surface-secondary hover:text-text-primary",
            )}
          >
            <item.icon
              className={cn("h-[18px] w-[18px]", active ? "text-primary-600" : "text-text-tertiary")}
              aria-hidden="true"
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export interface AccountSidebarProps {
  children: ReactNode;
}

/**
 * Bố cục khu vực tài khoản USER: sidebar 248px trên desktop,
 * chuyển thành Drawer trên mobile/tablet.
 */
export function AccountSidebar({ children }: AccountSidebarProps) {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-page flex-1 items-start gap-8 px-4 py-8">
      <aside className="hidden w-[248px] shrink-0 lg:block">
        <div className="sticky top-[86px] rounded-lg border border-border bg-surface p-3 shadow-card">
          <Suspense fallback={<UserNavFallback />}>
            <UserNav />
          </Suspense>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setNavOpen(true)}
          className="mb-4 inline-flex h-10 items-center gap-2 rounded-md border border-border-strong px-3 text-sm font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Menu tài khoản
        </button>
        {children}
      </div>

      <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" title="Tài khoản" width="sm">
        <Suspense fallback={<UserNavFallback />}>
          <UserNav onNavigate={() => setNavOpen(false)} />
        </Suspense>
      </Drawer>
    </div>
  );
}
