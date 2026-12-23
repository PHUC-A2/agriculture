import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Leaf, Mail, MapPin, Phone, ShieldCheck, Sparkles, Sprout, Truck } from "lucide-react";
import { ROUTES } from "@/constants/routes";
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

  const hasContact = Boolean(settings.contactPhone || settings.contactEmail || settings.contactAddress);

  return (
    <div className="flex flex-col">
      <section className="border-b border-border bg-primary-50/60">
        <div className="mx-auto w-full max-w-page px-4 py-14 md:py-20">
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <Badge variant="primary" icon={<Sprout className="h-3.5 w-3.5" aria-hidden="true" />}>
              Nông sản Việt
            </Badge>
            <h1 className="mt-4 flex items-center justify-center gap-2 text-3xl font-bold tracking-tight text-text-primary md:text-4xl">
              <Sprout className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
              {settings.siteName}
            </h1>
            <p className="mt-3 max-w-2xl text-base text-text-secondary">
              Kết nối nông sản sạch từ các vùng trồng địa phương đến tận bàn ăn của bạn — tươi ngon, rõ nguồn gốc.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href={ROUTES.public.products} className={PRIMARY_LINK}>
                Khám phá sản phẩm
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={ROUTES.public.about} className={OUTLINE_LINK}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Câu chuyện của chúng tôi
              </Link>
            </div>
            {settings.homeBanner ? (
              <ProductImage
                src={settings.homeBanner}
                alt={`Banner ${settings.siteName}`}
                className="mt-8 h-48 w-full rounded-xl border border-border object-cover md:h-64"
              />
            ) : null}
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

      <section className="border-b border-border">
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

      <section className="border-b border-border bg-surface-secondary/60">
        <div className="mx-auto grid w-full max-w-page gap-8 px-4 py-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-text-primary md:text-2xl">
              <Leaf className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
              Câu chuyện nông sản địa phương
            </h2>
            {settings.aboutContent ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-text-secondary">
                {settings.aboutContent}
              </p>
            ) : (
              <p className="mt-3 text-sm text-text-tertiary">
                Nội dung giới thiệu đang được cập nhật.
              </p>
            )}
            <Link
              href={ROUTES.public.about}
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 transition-colors duration-150 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
            >
              Tìm hiểu thêm
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FeatureCard
              icon={<Leaf className="h-5 w-5" aria-hidden="true" />}
              title="Tươi ngon mỗi ngày"
              description="Thu hoạch và vận chuyển trong ngày để giữ trọn hương vị."
            />
            <FeatureCard
              icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
              title="Rõ nguồn gốc"
              description="Minh bạch vùng trồng, quy trình canh tác và kiểm định."
            />
            <FeatureCard
              icon={<Truck className="h-5 w-5" aria-hidden="true" />}
              title="Giao hàng tận nơi"
              description="Đóng gói cẩn thận, giao nhanh trong nội thành."
            />
            <FeatureCard
              icon={<Sprout className="h-5 w-5" aria-hidden="true" />}
              title="Hỗ trợ nông dân"
              description="Kết nối trực tiếp, tăng thu nhập cho bà con địa phương."
            />
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto w-full max-w-page px-4 py-12">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-text-primary md:text-2xl">
            <Phone className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            Liên hệ với chúng tôi
          </h2>
          {hasContact ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {settings.contactPhone && (
                <ContactCard
                  icon={<Phone className="h-5 w-5" aria-hidden="true" />}
                  label="Điện thoại"
                  value={settings.contactPhone}
                  href={`tel:${settings.contactPhone.replace(/\s/g, "")}`}
                />
              )}
              {settings.contactEmail && (
                <ContactCard
                  icon={<Mail className="h-5 w-5" aria-hidden="true" />}
                  label="Email"
                  value={settings.contactEmail}
                  href={`mailto:${settings.contactEmail}`}
                />
              )}
              {settings.contactAddress && (
                <ContactCard
                  icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
                  label="Địa chỉ"
                  value={settings.contactAddress}
                />
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-border bg-surface shadow-card">
              <EmptyState
                title="Chưa có thông tin liên hệ"
                description="Thông tin liên hệ sẽ sớm được cập nhật."
              />
            </div>
          )}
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

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4 shadow-card">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
        {icon}
      </span>
      <p className="mt-3 text-sm font-semibold text-text-primary">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-text-tertiary">{description}</p>
    </div>
  );
}

function ContactCard({
  icon,
  label,
  value,
  href,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  href?: string;
}) {
  const content = (
    <>
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
        {icon}
      </span>
      <span className="mt-3 block text-xs font-medium uppercase tracking-wide text-text-muted">{label}</span>
      <span className="mt-1 block text-sm font-medium text-text-primary">{value}</span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        className="rounded-lg border border-border bg-surface p-4 shadow-card transition-colors duration-150 hover:border-primary-400 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
      >
        {content}
      </a>
    );
  }

  return <div className="rounded-lg border border-border bg-surface p-4 shadow-card">{content}</div>;
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col">
      <section className="border-b border-border bg-primary-50/60">
        <div className="mx-auto w-full max-w-page px-4 py-14 md:py-20">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-4">
            <Skeleton variant="rounded" className="h-6 w-28" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton variant="rounded" className="mt-2 h-11 w-48" />
          </div>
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
