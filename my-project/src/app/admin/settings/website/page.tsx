import { Suspense } from "react";
import type { Metadata } from "next";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";
import { WebsiteSettingsForm } from "@/components/admin/website-settings-form";

export const metadata: Metadata = {
  title: "Cấu hình website",
};

/** T10.2 — Cấu hình website (UC25). */
export default function AdminSettingsWebsitePage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <WebsiteContent />
    </Suspense>
  );
}

async function WebsiteContent() {
  await requireAdminPage(ROUTES.admin.settingsWebsite);
  return <WebsiteSettingsForm />;
}
