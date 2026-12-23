import { Suspense } from "react";
import type { Metadata } from "next";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { Skeleton } from "@/components/ui";
import { AboutEditor } from "@/components/admin/about-editor";

export const metadata: Metadata = {
  title: "Trang Giới thiệu",
};

/** T11.3 — Quản trị nội dung trang Giới thiệu (UC27). */
export default function AdminAboutPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" className="h-96 w-full" />}>
      <AboutContent />
    </Suspense>
  );
}

async function AboutContent() {
  await requireAdminPage(ROUTES.admin.about);
  return <AboutEditor />;
}
