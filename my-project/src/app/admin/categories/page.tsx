import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";

export const metadata: Metadata = {
  title: "Quản lý danh mục",
};

/** Trang quản lý danh mục (T08.2 — UC19). */
export default async function AdminCategoriesPage() {
  await requireAdminPage(ROUTES.admin.categories);
  return <CategoryManager />;
}
