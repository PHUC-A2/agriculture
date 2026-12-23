import { Suspense } from "react";
import type { Metadata } from "next";
import { AboutManager } from "@/components/admin";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Trang Giới thiệu",
};

/** T11.3 — Quản lý danh sách bài viết trang Giới thiệu (UC27). */
export default function AdminAboutPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <AboutContent />
    </Suspense>
  );
}

async function AboutContent() {
  await requireAdminPage(ROUTES.admin.about);
  return <AboutManager />;
}
