import { Suspense } from "react";
import type { Metadata } from "next";
import { AboutEditor } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sửa bài viết Giới thiệu",
};

interface AdminAboutEditPageProps {
  params: Promise<{ id: string }>;
}

/** T11.3 — Trang sửa một bài viết Giới thiệu (UC27). */
export default function AdminAboutEditPage({ params }: AdminAboutEditPageProps) {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <AboutEditContent params={params} />
    </Suspense>
  );
}

async function AboutEditContent({ params }: AdminAboutEditPageProps) {
  const { id } = await params;
  await requireAdminPage(ROUTES.admin.aboutEdit(id));
  return <AboutEditor pageId={id} />;
}
