import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { DeviceSessions } from "@/components/user";
import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = {
  title: "Cài đặt tài khoản",
};

/** Trang cài đặt tài khoản (UC06, UC17): đổi mật khẩu và danh sách phiên thiết bị. */
export default function AccountSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <Settings className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Cài đặt tài khoản
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">Quản lý thông tin bảo mật cho tài khoản của bạn.</p>
      </div>
      <ChangePasswordForm />
      <DeviceSessions />
    </div>
  );
}
