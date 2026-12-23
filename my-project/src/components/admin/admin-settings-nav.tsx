"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, Globe, ShieldCheck, UserCircle, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

interface AdminSettingsNavItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

const SETTINGS_NAV: AdminSettingsNavItem[] = [
  { key: "profile", label: "Hồ sơ", href: ROUTES.admin.settingsProfile, icon: UserCircle },
  { key: "security", label: "Bảo mật", href: ROUTES.admin.settingsSecurity, icon: ShieldCheck },
  { key: "website", label: "Website", href: ROUTES.admin.settingsWebsite, icon: Globe },
  { key: "payment", label: "Thanh toán", href: ROUTES.admin.settingsPayment, icon: CreditCard },
];

/** Điều hướng giữa các mục trong khu vực Cài đặt hệ thống (T10 — UC24–UC26). */
export function AdminSettingsNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Điều hướng cài đặt hệ thống"
      className="flex flex-wrap items-center gap-1 border-b border-border"
    >
      {SETTINGS_NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center gap-2 border-b-2 border-transparent px-4 text-sm font-medium transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
              active
                ? "border-primary-600 text-primary-700"
                : "text-text-secondary hover:text-text-primary",
            )}
          >
            <item.icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
