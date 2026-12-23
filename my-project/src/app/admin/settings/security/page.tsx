import { Suspense } from "react";
import type { Metadata } from "next";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";
import { DeviceSessions } from "@/components/user";
import { ChangePasswordForm } from "@/app/(user)/account/settings/change-password-form";

export const metadata: Metadata = {
  title: "Bảo mật quản trị",
};

/** T10.1 — Bảo mật tài khoản quản trị: đổi mật khẩu và phiên thiết bị (UC24). */
export default function AdminSettingsSecurityPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <SecurityContent />
    </Suspense>
  );
}

async function SecurityContent() {
  await requireAdminPage(ROUTES.admin.settingsSecurity);

  return (
    <div className="space-y-6">
      <ChangePasswordForm />
      <DeviceSessions />
    </div>
  );
}
