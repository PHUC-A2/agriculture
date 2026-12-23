import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Leaf, Mail, MapPin, Phone, ShieldCheck, Sparkles, Sprout, Truck } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { formatDateTime } from "@/lib/utils";
import { listPublicAboutPages } from "@/services/about.service";
import { getWebsiteSettings } from "@/services/catalog.service";
import { Breadcrumb, EmptyState, Skeleton } from "@/components/ui";
import { ProductImage } from "@/components/products";

/** T11.4 — Trang Giới thiệu: danh sách các bài viết đã xuất bản (BR-17, BR-18). */
export const metadata: Metadata = {
  title: "Giới thiệu",
  description: "Câu chuyện, sứ mệnh và thông tin về cửa hàng nông sản địa phương.",
};

const FEATURES = [
  {
    key: "fresh",
    icon: <Leaf className="h-5 w-5" aria-hidden="true" />,
    title: "Tươi ngon mỗi ngày",
    description: "Thu hoạch và vận chuyển trong ngày để giữ trọn hương vị.",
  },
  {
    key: "origin",
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    title: "Rõ nguồn gốc",
    description: "Minh bạch vùng trồng, quy trình canh tác và kiểm định.",
  },
  {
    key: "delivery",
    icon: <Truck className="h-5 w-5" aria-hidden="true" />,
    title: "Giao hàng tận nơi",
    description: "Đóng gói cẩn thận, giao nhanh trong nội thành.",
  },
  {
    key: "farmer",
    icon: <Sprout className="h-5 w-5" aria-hidden="true" />,
    title: "Hỗ trợ nông dân",
    description: "Kết nối trực tiếp, tăng thu nhập cho bà con địa phương.",
  },
];

export default function AboutPage() {
  return (
    <Suspense fallback={<AboutSkeleton />}>
      <AboutContent />
    </Suspense>
  );
}

async function AboutContent() {
  const [pages, settings] = await Promise.all([listPublicAboutPages(), getWebsiteSettings()]);
  const { siteName, contactPhone, contactEmail, contactAddress } = settings;
  const hasContact = Boolean(contactPhone || contactEmail || contactAddress);

  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <Breadcrumb items={[{ label: "Trang chủ", href: ROUTES.public.home }, { label: "Giới thiệu" }]} />

      <div className="mx-auto mt-4 max-w-3xl">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-text-primary">
          <Sparkles className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
          Giới thiệu
        </h1>
        <p className="mt-2 text-sm text-text-tertiary">{siteName}</p>
        <p className="mt-4 text-sm leading-relaxed text-text-secondary">
          Khám phá câu chuyện, sứ mệnh và những cam kết của chúng tôi dành cho khách hàng.
        </p>
      </div>

      <section className="mx-auto mt-8 max-w-3xl">
        {pages.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {pages.map((page) => (
              <AboutArticleCard key={page.id} page={page} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-surface shadow-card">
            <EmptyState
              title="Nội dung đang được cập nhật"
              description="Thông tin giới thiệu sẽ sớm được bổ sung."
            />
          </div>
        )}
      </section>

      <section className="mx-auto mt-12 max-w-3xl">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-text-primary md:text-2xl">
          <Leaf className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Vì sao chọn chúng tôi
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <FeatureCard
              key={feature.key}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
            />
          ))}
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-3xl">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-text-primary md:text-2xl">
          <Phone className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Liên hệ với chúng tôi
        </h2>
        {hasContact ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {contactPhone && (
              <ContactCard
                icon={<Phone className="h-5 w-5" aria-hidden="true" />}
                label="Điện thoại"
                value={contactPhone}
                href={`tel:${contactPhone.replace(/\s/g, "")}`}
              />
            )}
            {contactEmail && (
              <ContactCard
                icon={<Mail className="h-5 w-5" aria-hidden="true" />}
                label="Email"
                value={contactEmail}
                href={`mailto:${contactEmail}`}
              />
            )}
            {contactAddress && (
              <ContactCard
                icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
                label="Địa chỉ"
                value={contactAddress}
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
      </section>
    </div>
  );
}

function AboutArticleCard({
  page,
}: {
  page: { slug: string; title: string; thumbnail: string | null; excerpt: string; updatedAt: string };
}) {
  return (
    <Link
      href={ROUTES.public.aboutDetail(page.slug)}
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-card transition-colors duration-150 hover:border-primary-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
    >
      <div className="overflow-hidden border-b border-border">
        <ProductImage
          src={page.thumbnail}
          alt={page.title}
          className="aspect-[16/9] w-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-base font-semibold text-text-primary group-hover:text-primary-700">
          {page.title}
        </h2>
        {page.excerpt && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-secondary">{page.excerpt}</p>
        )}
        <span className="mt-auto pt-3 text-xs text-text-tertiary">
          Cập nhật: {formatDateTime(page.updatedAt)}
        </span>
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

function AboutSkeleton() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <Skeleton className="h-4 w-40" />
      <div className="mx-auto mt-4 max-w-3xl">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="mt-3 h-4 w-32" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <Skeleton variant="rounded" className="h-56 w-full" />
          <Skeleton variant="rounded" className="h-56 w-full" />
        </div>
      </div>
    </div>
  );
}
