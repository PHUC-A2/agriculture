import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Leaf, Mail, MapPin, Phone, ShieldCheck, Sparkles, Sprout, Truck } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { isRichTextEmpty, sanitizeRichTextHtml } from "@/lib/sanitize-html";
import { getPublicAboutPage } from "@/services/about.service";
import { getWebsiteSettings } from "@/services/catalog.service";
import { EmptyState, Skeleton, SkeletonText } from "@/components/ui";
import { ProductImage } from "@/components/products";

const FALLBACK_TITLE = "Giới thiệu";

/** T11.4 — SEO lấy từ `meta_title`/`meta_description` của bảng `about_pages`. */
export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  const page = await getPublicAboutPage();

  return {
    title: page.metaTitle?.trim() || page.title?.trim() || FALLBACK_TITLE,
    description: page.metaDescription?.trim() || undefined,
  };
}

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

/** T11.4 — Trang giới thiệu (nội dung có cấu trúc từ `about_pages`). */
export default function AboutPage() {
  return (
    <Suspense fallback={<AboutSkeleton />}>
      <AboutContent />
    </Suspense>
  );
}

async function AboutContent() {
  const [page, settings] = await Promise.all([getPublicAboutPage(), getWebsiteSettings()]);
  const { siteName, contactPhone, contactEmail, contactAddress } = settings;
  const hasContact = Boolean(contactPhone || contactEmail || contactAddress);

  // Làm sạch lần nữa ở khâu render phía server trước khi đưa vào DOM (BR-19).
  const content = sanitizeRichTextHtml(page.content);
  const title = page.title.trim() || FALLBACK_TITLE;

  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-text-primary">
          <Sparkles className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
          {title}
        </h1>
        <p className="mt-2 text-sm text-text-tertiary">{siteName}</p>

        {page.published ? (
          <>
            {page.thumbnail && (
              <div className="mt-6 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
                <ProductImage
                  src={page.thumbnail}
                  alt={title}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            )}
            {!isRichTextEmpty(content) && (
              <div
                className="rich-text mt-6"
                // Nội dung đã được làm sạch ở cả Service và khâu render (BR-19).
                dangerouslySetInnerHTML={{ __html: content }}
              />
            )}
          </>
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
