import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, Sparkles } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { isServiceError } from "@/lib/service-error";
import { isRichTextEmpty, sanitizeRichTextHtml } from "@/lib/sanitize-html";
import { formatDateTime } from "@/lib/utils";
import type { PublicAboutPageDto } from "@/models/about.model";
import { getPublicAboutPageBySlug } from "@/services/about.service";
import { Breadcrumb, Skeleton } from "@/components/ui";
import type { BreadcrumbItem } from "@/components/ui";
import { ProductImage } from "@/components/products";

const FALLBACK_TITLE = "Giới thiệu";

export interface AboutDetailPageProps {
  params: Promise<{ slug: string }>;
}

/** T11.4 — SEO lấy từ `meta_title`/`meta_description` của bài viết (BR-19). */
export async function generateMetadata({ params }: AboutDetailPageProps): Promise<Metadata> {
  "use cache";
  const { slug } = await params;

  try {
    const page = await getPublicAboutPageBySlug(slug);
    return {
      title: page.metaTitle?.trim() || page.title?.trim() || FALLBACK_TITLE,
      description: page.metaDescription?.trim() || undefined,
    };
  } catch {
    return { title: "Không tìm thấy bài viết" };
  }
}

export default function AboutDetailPage({ params }: AboutDetailPageProps) {
  return (
    <Suspense fallback={<AboutDetailSkeleton />}>
      <AboutDetailContent params={params} />
    </Suspense>
  );
}

async function AboutDetailContent({ params }: AboutDetailPageProps) {
  const { slug } = await params;

  let page: PublicAboutPageDto;
  try {
    page = await getPublicAboutPageBySlug(slug);
  } catch (error) {
    if (isServiceError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  }

  // Làm sạch lần nữa ở khâu render phía server trước khi đưa vào DOM (BR-19).
  const content = sanitizeRichTextHtml(page.content);
  const title = page.title.trim() || FALLBACK_TITLE;

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Trang chủ", href: ROUTES.public.home },
    { label: "Giới thiệu", href: ROUTES.public.about },
    { label: title },
  ];

  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <Breadcrumb items={breadcrumbItems} />

      <article className="mx-auto mt-6 max-w-3xl">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-text-primary">
          <Sparkles className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
          {title}
        </h1>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-text-tertiary">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          Cập nhật: {formatDateTime(page.updatedAt)}
        </p>

        {page.thumbnail && (
          <div className="mt-6 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
            <ProductImage
              src={page.thumbnail}
              alt={title}
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        )}

        {!isRichTextEmpty(content) ? (
          <div
            className="rich-text mt-6"
            // Nội dung đã được làm sạch ở cả Service và khâu render (BR-19).
            dangerouslySetInnerHTML={{ __html: content }}
          />
        ) : (
          <p className="mt-6 text-sm text-text-tertiary">Nội dung đang được cập nhật.</p>
        )}
      </article>
    </div>
  );
}

function AboutDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <Skeleton className="h-4 w-56" />
      <div className="mx-auto mt-6 max-w-3xl">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="mt-3 h-4 w-40" />
        <Skeleton variant="rounded" className="mt-6 aspect-[16/9] w-full" />
        <Skeleton variant="rounded" className="mt-6 h-40 w-full" />
      </div>
    </div>
  );
}
