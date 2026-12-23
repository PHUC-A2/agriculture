import { Suspense } from "react";
import type { Metadata } from "next";
import { AboutEditor } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Thêm bài viết Giới thiệu",
};

/** T11.3 — Trang thêm bài viết Giới thiệu mới (UC27). */
export default function AdminAboutCreatePage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <AboutCreateContent />
    </Suspense>
  );
}

async function AboutCreateContent() {
  await requireAdminPage(ROUTES.admin.aboutNew);
  return <AboutEditor />;
}
