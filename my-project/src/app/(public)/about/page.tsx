import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { getWebsiteSettings } from "@/services/catalog.service";
import { EmptyState, Skeleton, SkeletonText } from "@/components/ui";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description: "Tìm hiểu về nông sản địa phương — hành trình từ vùng trồng đến bàn ăn của bạn.",
};

/** T04.4 — Trang giới thiệu (nội dung từ `website_settings.about_content`). */
export default function AboutPage() {
  return (
    <Suspense fallback={<AboutSkeleton />}>
      <AboutContent />
    </Suspense>
  );
}

async function AboutContent() {
  const settings = await getWebsiteSettings();

  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-text-primary">
          <Sparkles className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
          Giới thiệu
        </h1>
        <p className="mt-2 text-sm text-text-tertiary">{settings.siteName}</p>

        {settings.aboutContent ? (
          <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-text-secondary">
            {settings.aboutContent}
          </div>
        ) : (
          <div className="mt-6 rounded-lg border border-border bg-surface shadow-card">
            <EmptyState
              title="Nội dung đang được cập nhật"
              description="Thông tin giới thiệu sẽ sớm được bổ sung."
            />
          </div>
        )}

        <Link
          href={ROUTES.public.products}
          className="mt-8 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-600 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          Khám phá sản phẩm
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

function AboutSkeleton() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="mt-3 h-4 w-32" />
        <div className="mt-6">
          <SkeletonText lines={6} />
        </div>
      </div>
    </div>
  );
}
