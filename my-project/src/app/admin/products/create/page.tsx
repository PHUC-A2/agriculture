import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";

export const metadata: Metadata = {
  title: "Thêm sản phẩm",
};

/** Trang thêm sản phẩm mới (T08.3 — UC20). */
export default async function AdminProductCreatePage() {
  await requireAdminPage(`${ROUTES.admin.products}/create`);
  return <ProductEditor />;
}
