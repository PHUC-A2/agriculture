import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { getWebsiteSettings } from "@/services/catalog.service";
import { EmptyState, Skeleton, SkeletonText } from "@/components/ui";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Liên hệ với chúng tôi qua điện thoại, email hoặc địa chỉ cửa hàng.",
};

/** T04.4 — Trang liên hệ (thông tin từ `website_settings`). */
export default function ContactPage() {
  return (
    <Suspense fallback={<ContactSkeleton />}>
      <ContactContent />
    </Suspense>
  );
}

async function ContactContent() {
  const { siteName, contactPhone, contactEmail, contactAddress } = await getWebsiteSettings();

  const hasContact = Boolean(contactPhone || contactEmail || contactAddress);

  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-text-primary">
          <Phone className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
          Liên hệ
        </h1>
        <p className="mt-2 text-sm text-text-tertiary">
          {siteName} luôn sẵn sàng lắng nghe và hỗ trợ bạn.
        </p>

        {hasContact ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {contactPhone && (
              <ContactBox
                icon={<Phone className="h-5 w-5" aria-hidden="true" />}
                label="Điện thoại"
                value={contactPhone}
                href={`tel:${contactPhone.replace(/\s/g, "")}`}
              />
            )}
            {contactEmail && (
              <ContactBox
                icon={<Mail className="h-5 w-5" aria-hidden="true" />}
                label="Email"
                value={contactEmail}
                href={`mailto:${contactEmail}`}
              />
            )}
            {contactAddress && (
              <ContactBox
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
      </div>
    </div>
  );
}

function ContactBox({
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

function ContactSkeleton() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="mt-3 h-4 w-64" />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Skeleton variant="rounded" className="h-28 w-full" />
          <Skeleton variant="rounded" className="h-28 w-full" />
          <Skeleton variant="rounded" className="h-28 w-full" />
        </div>
        <div className="mt-6">
          <SkeletonText lines={2} />
        </div>
      </div>
    </div>
  );
}
