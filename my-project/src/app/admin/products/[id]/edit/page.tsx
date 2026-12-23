import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sửa sản phẩm",
};

interface AdminProductEditPageProps {
  params: Promise<{ id: string }>;
}

/** Trang sửa sản phẩm (T08.3 — UC20), kèm quản lý ảnh và tồn kho. */
export default function AdminProductEditPage({ params }: AdminProductEditPageProps) {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <ProductEditContent params={params} />
    </Suspense>
  );
}

async function ProductEditContent({ params }: AdminProductEditPageProps) {
  const { id } = await params;
  await requireAdminPage(`${ROUTES.admin.products}/${id}/edit`);
  return <ProductEditor productId={id} />;
}
