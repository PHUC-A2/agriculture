import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Thêm sản phẩm",
};

/** Trang thêm sản phẩm mới (T08.3 — UC20). */
export default function AdminProductCreatePage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <ProductCreateContent />
    </Suspense>
  );
}

async function ProductCreateContent() {
  await requireAdminPage(`${ROUTES.admin.products}/create`);
  return <ProductEditor />;
}
