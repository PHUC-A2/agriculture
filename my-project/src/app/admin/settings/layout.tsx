import type { ReactNode } from "react";
import { Settings } from "lucide-react";
import { AdminSettingsNav } from "@/components/admin/admin-settings-nav";

/**
 * Khung layout khu vực Cài đặt hệ thống (`/admin/settings/*` — T10):
 * tiêu đề khu vực + điều hướng giữa các mục (hồ sơ, bảo mật, website, thanh toán).
 */
export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <Settings className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Cài đặt hệ thống
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Quản lý hồ sơ quản trị, bảo mật và cấu hình website, thanh toán.
        </p>
      </div>
      <AdminSettingsNav />
      <div>{children}</div>
    </div>
  );
}
