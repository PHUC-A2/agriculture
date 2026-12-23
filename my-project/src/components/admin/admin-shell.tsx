"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Leaf,
  LogOut,
  Menu,
  PanelLeftClose,
  Settings,
  Store,
  UserCircle,
} from "lucide-react";
import { ADMIN_NAV } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { Avatar, Drawer, Dropdown } from "@/components/ui";
import { useLogout } from "@/hooks";

function findActiveSection(pathname: string) {
  return ADMIN_NAV.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
}

interface AdminNavListProps {
  collapsed: boolean;
  onNavigate?: () => void;
}

/** Danh sách menu quản trị, dùng chung cho sidebar desktop và drawer mobile. */
function AdminNavList({ collapsed, onNavigate }: AdminNavListProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Điều hướng quản trị" className="flex flex-col gap-1">
      {ADMIN_NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.key}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
              collapsed && "justify-center px-0",
              active
                ? "bg-primary-50 font-semibold text-primary-700"
                : "text-text-secondary hover:bg-surface-secondary hover:text-text-primary",
            )}
          >
            <item.icon
              className={cn("h-[18px] w-[18px] shrink-0", active ? "text-primary-600" : "text-text-tertiary")}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export interface AdminShellUser {
  name: string;
  /** Ảnh đại diện quản trị viên; null thì hiển thị biểu tượng mặc định. */
  avatarUrl?: string | null;
}

export interface AdminShellProps {
  children: ReactNode;
  /** Quản trị viên đang đăng nhập, null thì dùng nhãn mặc định. */
  user?: AdminShellUser | null;
}

/**
 * Khung giao diện quản trị: sidebar 248px (thu gọn 72px) trên desktop,
 * Drawer trên mobile; kèm thanh tiêu đề và khu vực nội dung.
 *
 * Khi thu gọn, logo ở đầu sidebar trở thành nút mở rộng — nút luôn nằm ở trên
 * cùng nên người dùng không phải cuộn xuống đáy mới mở lại được menu.
 */
export function AdminShell({ children, user = null }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useLogout();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeSection = findActiveSection(pathname);

  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 ease-out lg:flex",
          collapsed ? "w-[72px]" : "w-[248px]",
        )}
      >
        <div
          className={cn(
            "flex h-[70px] items-center gap-2 border-b border-border px-3",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Mở rộng menu"
              title="Mở rộng menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
            >
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <>
              <Link
                href={ROUTES.admin.dashboard}
                className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white">
                  <Leaf className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="truncate text-sm font-semibold text-text-primary">Quản trị</span>
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Thu gọn menu"
                className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-md text-text-tertiary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <PanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <AdminNavList collapsed={collapsed} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[70px] items-center gap-3 border-b border-border bg-surface px-4">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Mở menu quản trị"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <h1 className="truncate text-base font-semibold text-text-primary">
            {activeSection?.label ?? "Quản trị"}
          </h1>

          <div className="ml-auto">
            <Dropdown
              trigger={
                <span className="inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary">
                  {user?.avatarUrl ? (
                    <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                  ) : (
                    <UserCircle className="h-5 w-5" aria-hidden="true" />
                  )}
                  <span className="hidden max-w-[10rem] truncate sm:block">{user?.name ?? "Quản trị viên"}</span>
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </span>
              }
              items={[
                {
                  key: "storefront",
                  label: "Về trang khách",
                  icon: <Store className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => router.push(ROUTES.public.home),
                },
                {
                  key: "settings",
                  label: "Cài đặt hệ thống",
                  icon: <Settings className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => router.push(ROUTES.admin.settings),
                },
                {
                  key: "logout",
                  label: "Đăng xuất",
                  icon: <LogOut className="h-4 w-4" aria-hidden="true" />,
                  danger: true,
                  onSelect: () => void logout(),
                },
              ]}
            />
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} side="left" title="Quản trị" width="sm">
        <AdminNavList collapsed={false} onNavigate={() => setMobileOpen(false)} />
      </Drawer>
    </div>
  );
}
