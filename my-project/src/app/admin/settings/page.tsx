import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";

/** Trang gốc Cài đặt hệ thống — chuyển hướng tới tab Hồ sơ. */
export default function AdminSettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsRedirect />
    </Suspense>
  );
}

async function SettingsRedirect() {
  await requireAdminPage(ROUTES.admin.settings);
  return redirect(ROUTES.admin.settingsProfile);
}
