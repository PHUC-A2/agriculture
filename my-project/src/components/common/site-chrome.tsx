import { CartAuthSync } from "@/components/cart";
import { getCurrentSessionUser } from "@/lib/auth";
import { getWebsiteSettings } from "@/services/catalog.service";
import { Footer } from "./footer";
import { Header } from "./header";

/**
 * Header công khai có dữ liệu (T04.4): đọc `website_settings` cho tên website
 * và phiên đăng nhập hiện tại để hiển thị menu tài khoản.
 *
 * Đây là Server Component đọc dữ liệu chưa cache (DB + cookie) nên luôn được
 * bọc trong `<Suspense>` ở layout để không chặn prerender (Cache Components).
 *
 * `<CartAuthSync>` chuyển cờ đăng nhập này xuống `CartProvider` (T05.1): Khách không
 * gọi `GET /api/cart` nên không còn response 401 trong Console.
 */
export async function SiteHeader() {
  const [settings, user] = await Promise.all([getWebsiteSettings(), getCurrentSessionUser()]);

  return (
    <>
      <CartAuthSync isAuthenticated={user !== null} />
      <Header
        siteName={settings.siteName}
        siteLogo={settings.siteLogo}
        user={user ? { name: user.fullName, avatarUrl: user.avatarUrl, role: user.role } : null}
      />
    </>
  );
}

/**
 * Footer công khai có dữ liệu (T04.4): thông tin liên hệ lấy từ `website_settings`.
 */
export async function SiteFooter() {
  const settings = await getWebsiteSettings();

  return (
    <Footer
      siteName={settings.siteName}
      description={settings.footerContent ?? undefined}
      phone={settings.contactPhone ?? undefined}
      email={settings.contactEmail ?? undefined}
      address={settings.contactAddress ?? undefined}
    />
  );
}
