import { Suspense } from "react";
import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Quản lý danh mục",
};

/** Trang quản lý danh mục (T08.2 — UC19). */
export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <CategoriesContent />
    </Suspense>
  );
}

async function CategoriesContent() {
  await requireAdminPage(ROUTES.admin.categories);
  return <CategoryManager />;
}
