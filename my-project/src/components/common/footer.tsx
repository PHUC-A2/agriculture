import Link from "next/link";
import { Compass, Headset, Leaf, LifeBuoy, Mail, MapPin, Phone } from "lucide-react";
import { PUBLIC_NAV } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { getCurrentYear } from "@/lib/datetime";

export interface FooterProps {
  siteName?: string;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
}

const SUPPORT_LINKS = [
  { key: "cart", label: "Giỏ hàng", href: ROUTES.public.cart },
  { key: "about", label: "Giới thiệu", href: ROUTES.public.about },
  { key: "contact", label: "Liên hệ", href: ROUTES.public.contact },
];

/** Footer công khai: thông tin thương hiệu, liên kết nhanh và thông tin liên hệ. */
export async function Footer({
  siteName = "Nông sản địa phương",
  description = "Kết nối nông sản sạch từ các vùng trồng địa phương đến tận bàn ăn của bạn — tươi ngon, rõ nguồn gốc.",
  phone = "1900 0000",
  email = "lienhe@nongsandiaphuong.vn",
  address = "Việt Nam",
}: FooterProps) {
  const year = await getCurrentYear();

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto grid w-full max-w-page gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold text-text-primary">{siteName}</span>
          </div>
          <p className="text-sm leading-relaxed text-text-tertiary">{description}</p>
        </div>

        <nav aria-label="Liên kết nhanh">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <Compass className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
            Khám phá
          </h2>
          <ul className="mt-3 space-y-2">
            {PUBLIC_NAV.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="text-sm text-text-tertiary transition-colors duration-150 hover:text-primary-700"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Hỗ trợ khách hàng">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <LifeBuoy className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
            Hỗ trợ
          </h2>
          <ul className="mt-3 space-y-2">
            {SUPPORT_LINKS.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="text-sm text-text-tertiary transition-colors duration-150 hover:text-primary-700"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <Headset className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
            Liên hệ
          </h2>
          <ul className="mt-3 space-y-3 text-sm text-text-tertiary">
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
              <span>{phone}</span>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
              <span>{email}</span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
              <span>{address}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border-light">
        <p className="mx-auto w-full max-w-page px-4 py-4 text-center text-xs text-text-muted">
          © {year} {siteName}. Bảo lưu mọi quyền.
        </p>
      </div>
    </footer>
  );
}
