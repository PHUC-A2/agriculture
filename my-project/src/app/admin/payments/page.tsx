import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentManager } from "@/components/admin/payment-manager";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Quản lý thanh toán",
};

/** Trang quản lý thanh toán (T09.2 — UC22). */
export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <PaymentsContent />
    </Suspense>
  );
}

async function PaymentsContent() {
  await requireAdminPage(ROUTES.admin.payments);
  return <PaymentManager />;
}
