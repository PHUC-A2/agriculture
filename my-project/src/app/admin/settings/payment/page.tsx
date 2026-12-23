import { Suspense } from "react";
import type { Metadata } from "next";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";
import { PaymentSettingsForm } from "@/components/admin/payment-settings-form";

export const metadata: Metadata = {
  title: "Cấu hình thanh toán",
};

/** T10.3 — Cấu hình thanh toán (UC26). */
export default function AdminSettingsPaymentPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <PaymentContent />
    </Suspense>
  );
}

async function PaymentContent() {
  await requireAdminPage(ROUTES.admin.settingsPayment);
  return <PaymentSettingsForm />;
}
