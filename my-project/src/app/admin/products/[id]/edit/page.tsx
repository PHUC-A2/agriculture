import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";

export const metadata: Metadata = {
  title: "Sửa sản phẩm",
};

interface AdminProductEditPageProps {
  params: Promise<{ id: string }>;
}

/** Trang sửa sản phẩm (T08.3 — UC20), kèm quản lý ảnh và tồn kho. */
export default async function AdminProductEditPage({ params }: AdminProductEditPageProps) {
  const { id } = await params;
  await requireAdminPage(`${ROUTES.admin.products}/${id}/edit`);
  return <ProductEditor productId={id} />;
}
