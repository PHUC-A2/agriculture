"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  ShoppingCart,
  UserCircle,
  UserPlus,
} from "lucide-react";
import { PUBLIC_NAV } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { Drawer, Dropdown, SearchInput } from "@/components/ui";
import { useCart } from "@/components/cart";
import { ProductImage } from "@/components/products";
import { useLogout } from "@/hooks";

export interface HeaderUser {
  name: string;
  role: "ADMIN" | "USER";
}

export interface HeaderProps {
  /** Tên hiển thị của website (lấy từ website_settings). */
  siteName?: string;
  /** Logo website (lấy từ website_settings); null thì dùng biểu tượng mặc định. */
  siteLogo?: string | null;
  /** Người dùng đang đăng nhập, null nếu là khách. */
  user?: HeaderUser | null;
}

function isNavActive(pathname: string, href: string): boolean {
  if (href === ROUTES.public.home) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function navItemClass(active: boolean): string {
  return cn(
    "inline-flex h-10 items-center rounded-md px-3 text-sm font-medium transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
    active
      ? "bg-primary-50 text-primary-700"
      : "text-text-secondary hover:bg-surface-secondary hover:text-text-primary",
  );
}

/** Header công khai: logo trái, nav giữa, tìm kiếm + giỏ hàng + tài khoản phải. */
export function Header({ siteName = "Nông sản địa phương", siteLogo = null, user = null }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, openDrawer } = useCart();
  const { logout } = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [keyword, setKeyword] = useState("");

  const handleLogout = () => {
    setMobileOpen(false);
    void logout();
  };

  const submitSearch = () => {
    const value = keyword.trim();
    if (value.length === 0) {
      router.push(ROUTES.public.products);
      return;
    }
    router.push(`${ROUTES.public.products}?keyword=${encodeURIComponent(value)}`);
    setMobileOpen(false);
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      submitSearch();
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-surface">
      <div className="mx-auto flex h-[70px] w-full max-w-page items-center gap-3 px-4">
        <Link
          href={ROUTES.public.home}
          className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          {siteLogo ? (
            <ProductImage
              src={siteLogo}
              alt={siteName}
              className="h-9 w-9 rounded-lg border border-border object-cover"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <span className="hidden text-base font-semibold text-text-primary sm:block">{siteName}</span>
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden flex-1 justify-center gap-1 lg:flex">
          {PUBLIC_NAV.map((item) => (
            <Link key={item.key} href={item.href} className={navItemClass(isNavActive(pathname, item.href))}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <div className="hidden w-56 md:block lg:w-64">
            <SearchInput
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              onClear={() => setKeyword("")}
              placeholder="Tìm nông sản..."
              aria-label="Tìm kiếm sản phẩm"
            />
          </div>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={itemCount > 0 ? `Giỏ hàng, ${itemCount} sản phẩm` : "Giỏ hàng"}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-md text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {itemCount > 0 && (
              <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary-600 px-1 text-[11px] font-semibold leading-none text-white">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </button>

          {user ? (
            <Dropdown
              trigger={
                <span className="inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary">
                  <UserCircle className="h-5 w-5" aria-hidden="true" />
                  <span className="hidden max-w-[8rem] truncate sm:block">{user.name}</span>
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </span>
              }
              items={[
                ...(user.role === "ADMIN"
                  ? [
                      {
                        key: "admin",
                        label: "Trang quản trị",
                        icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
                        onSelect: () => router.push(ROUTES.admin.dashboard),
                      },
                    ]
                  : []),
                {
                  key: "account",
                  label: "Tài khoản của tôi",
                  icon: <UserCircle className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => router.push(ROUTES.user.account),
                },
                {
                  key: "logout",
                  label: "Đăng xuất",
                  icon: <LogOut className="h-4 w-4" aria-hidden="true" />,
                  danger: true,
                  onSelect: handleLogout,
                },
              ]}
            />
          ) : (
            <div className="hidden items-center gap-1 sm:flex">
              <Link
                href={ROUTES.auth.login}
                className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Đăng nhập
              </Link>
              <Link
                href={ROUTES.auth.register}
                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-primary-600 px-3 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Đăng ký
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Mở menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} side="left" title="Menu" width="sm">
        <div className="space-y-4">
          <SearchInput
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            onClear={() => setKeyword("")}
            placeholder="Tìm nông sản..."
            aria-label="Tìm kiếm sản phẩm"
          />
          <nav aria-label="Điều hướng di động" className="flex flex-col gap-1">
            {PUBLIC_NAV.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn("flex items-center gap-3 px-3", navItemClass(isNavActive(pathname, item.href)))}
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            ))}
          </nav>
          {!user && (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <Link
                href={ROUTES.auth.login}
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border-strong text-sm font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-secondary"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Đăng nhập
              </Link>
              <Link
                href={ROUTES.auth.register}
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-600 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Đăng ký
              </Link>
            </div>
          )}
          {user && (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              {user.role === "ADMIN" && (
                <Link
                  href={ROUTES.admin.dashboard}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-600 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Trang quản trị
                </Link>
              )}
              <Link
                href={ROUTES.user.account}
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border-strong text-sm font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-secondary"
              >
                <UserCircle className="h-4 w-4" aria-hidden="true" />
                Tài khoản của tôi
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md text-sm font-medium text-error transition-colors duration-150 hover:bg-error/10"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </Drawer>
    </header>
  );
}
