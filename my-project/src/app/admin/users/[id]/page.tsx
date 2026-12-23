import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerDetailAdmin } from "@/components/admin/customer-detail-admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Chi tiết khách hàng",
};

interface AdminUserDetailPageProps {
  params: Promise<{ id: string }>;
}

/** Trang chi tiết khách hàng (T09.3 — UC23), kèm thao tác khóa/mở khóa tài khoản. */
export default function AdminUserDetailPage({ params }: AdminUserDetailPageProps) {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <UserDetailContent params={params} />
    </Suspense>
  );
}

async function UserDetailContent({ params }: AdminUserDetailPageProps) {
  const { id } = await params;
  await requireAdminPage(ROUTES.admin.userDetail(id));
  return <CustomerDetailAdmin userId={id} />;
}
