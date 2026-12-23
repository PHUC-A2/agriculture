import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductManager } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Quản lý sản phẩm",
};

/** Trang quản lý sản phẩm (T08.3 — UC20). */
export default function AdminProductsPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <ProductsContent />
    </Suspense>
  );
}

async function ProductsContent() {
  await requireAdminPage(ROUTES.admin.products);
  return <ProductManager />;
}
