import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerManager } from "@/components/admin/customer-manager";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Quản lý khách hàng",
};

/** Trang quản lý khách hàng (T09.3 — UC23). */
export default function AdminUsersPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <UsersContent />
    </Suspense>
  );
}

async function UsersContent() {
  await requireAdminPage(ROUTES.admin.users);
  return <CustomerManager />;
}
