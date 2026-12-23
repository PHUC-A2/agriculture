import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, Sprout } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { CategoryDto } from "@/models/catalog.model";
import { getHomeData } from "@/services/catalog.service";
import { Badge, EmptyState, Skeleton } from "@/components/ui";
import { ProductGrid, ProductGridSkeleton, ProductImage } from "@/components/products";

export const metadata: Metadata = {
  title: "Trang chủ",
  description: "Khám phá nông sản sạch từ các vùng trồng địa phương — tươi ngon, rõ nguồn gốc.",
};

const PRIMARY_LINK =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary-600 px-5 text-base font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";
const OUTLINE_LINK =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border-strong px-5 text-base font-medium text-text-primary transition-colors duration-150 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";
/** Nút phụ khi nằm trên ảnh banner (nền tối) — cần màu sáng để đủ tương phản. */
const OUTLINE_LINK_ON_BANNER =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/70 bg-white/10 px-5 text-base font-medium text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2";

/** T04.1 — Trang chủ (UC07). Nội dung đọc dữ liệu trong `<Suspense>` để không chặn prerender. */
export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const { settings, featuredCategories, featuredProducts, latestProducts } = await getHomeData();
  const hasBanner = Boolean(settings.homeBanner);

  return (
    <div className="flex flex-col">
      {/* Banner: ảnh là lớp dưới cùng, khẩu hiệu phủ lên trên qua lớp mờ trong suốt. */}
      <section
        className={cn(
          "relative isolate overflow-hidden border-b border-border",
          !hasBanner && "bg-primary-50/60",
        )}
      >
        {settings.homeBanner ? (
          <>
            <ProductImage
              src={settings.homeBanner}
              alt={`Banner ${settings.siteName}`}
              className="absolute inset-0 h-full w-full"
            />
            <div className="absolute inset-0 bg-text-primary/55" aria-hidden="true" />
          </>
        ) : null}

        <div className="relative mx-auto flex min-h-48 w-full max-w-page flex-col items-center justify-center px-4 py-10 text-center">
          <Badge variant="primary" icon={<Sprout className="h-3.5 w-3.5" aria-hidden="true" />}>
            Nông sản Việt
          </Badge>
          <h1
            className={cn(
              "mt-4 flex items-center justify-center gap-2 text-3xl font-bold tracking-tight md:text-4xl",
              hasBanner ? "text-white" : "text-text-primary",
            )}
          >
            <Sprout
              className={cn("h-6 w-6 shrink-0", hasBanner ? "text-white" : "text-primary-600")}
              aria-hidden="true"
            />
            {settings.siteName}
          </h1>
          <p className={cn("mt-3 max-w-2xl text-base", hasBanner ? "text-white/90" : "text-text-secondary")}>
            Kết nối nông sản sạch từ các vùng trồng địa phương đến tận bàn ăn của bạn — tươi ngon, rõ nguồn gốc.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href={ROUTES.public.products} className={PRIMARY_LINK}>
              Khám phá sản phẩm
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href={ROUTES.public.about} className={hasBanner ? OUTLINE_LINK_ON_BANNER : OUTLINE_LINK}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Câu chuyện của chúng tôi
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-page px-4 py-12">
          <SectionHeading
            title="Danh mục nổi bật"
            description="Chọn nhóm nông sản bạn đang quan tâm"
            href={ROUTES.public.products}
          />
          {featuredCategories.length > 0 ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {featuredCategories.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-border bg-surface shadow-card">
              <EmptyState
                title="Chưa có danh mục"
                description="Danh mục nông sản sẽ sớm được cập nhật."
              />
            </div>
          )}
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-page px-4 py-12">
          <SectionHeading
            title="Sản phẩm nổi bật"
            description="Được chọn lọc từ các vùng trồng uy tín"
            href={ROUTES.public.products}
          />
          <div className="mt-6">
            <ProductGrid
              products={featuredProducts}
              emptyTitle="Chưa có sản phẩm nổi bật"
              emptyDescription="Các sản phẩm nổi bật sẽ sớm được cập nhật."
            />
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto w-full max-w-page px-4 py-12">
          <SectionHeading title="Sản phẩm mới nhất" href={ROUTES.public.products} />
          <div className="mt-6">
            <ProductGrid
              products={latestProducts}
              emptyTitle="Chưa có sản phẩm"
              emptyDescription="Cửa hàng đang cập nhật nông sản mới."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function SectionHeading({
  title,
  description,
  href,
  linkLabel = "Xem tất cả",
}: {
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold text-text-primary md:text-2xl">
          <Sparkles className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-text-tertiary">{description}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 transition-colors duration-150 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          {linkLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

function CategoryCard({ category }: { category: CategoryDto }) {
  return (
    <Link
      href={ROUTES.public.category(category.slug)}
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-card transition-all duration-150 hover:border-border-hover hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
    >
      <ProductImage src={category.imageUrl} alt={category.name} className="aspect-square w-full" />
      <div className="flex flex-1 flex-col gap-0.5 p-3">
        <span className="line-clamp-1 text-sm font-semibold text-text-primary">{category.name}</span>
        <span className="text-xs text-text-tertiary">{category.productCount} sản phẩm</span>
      </div>
    </Link>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col">
      <section className="border-b border-border bg-primary-50/60">
        <div className="mx-auto flex min-h-48 w-full max-w-page flex-col items-center justify-center gap-4 px-4 py-10">
          <Skeleton variant="rounded" className="h-6 w-28" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton variant="rounded" className="mt-2 h-11 w-48" />
        </div>
      </section>
      <div className="mx-auto w-full max-w-page px-4 py-12">
        <Skeleton className="h-7 w-48" />
        <div className="mt-6">
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    </div>
  );
}
