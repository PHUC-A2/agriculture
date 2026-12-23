import type { Metadata } from "next";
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
        <h1 className="text-xl font-semibold text-text-primary">Cài đặt tài khoản</h1>
        <p className="mt-1 text-sm text-text-tertiary">Quản lý thông tin bảo mật cho tài khoản của bạn.</p>
      </div>
      <ChangePasswordForm />
      <DeviceSessions />
    </div>
  );
}
