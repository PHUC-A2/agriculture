import type { Metadata } from "next";
import { ProductManager } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";

export const metadata: Metadata = {
  title: "Quản lý sản phẩm",
};

/** Trang quản lý sản phẩm (T08.3 — UC20). */
export default async function AdminProductsPage() {
  await requireAdminPage(ROUTES.admin.products);
  return <ProductManager />;
}
