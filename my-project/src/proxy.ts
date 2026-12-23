import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE_NAME } from "@/lib/cookies";
import { verifyAccessToken } from "@/lib/jwt";
import { PUBLIC_ADMIN_PATH } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";

/**
 * Proxy (Next.js 16 thay thế `middleware.ts` bằng `proxy.ts` — T03.4).
 *
 * Nhiệm vụ:
 * 1. Phân quyền khu vực yêu cầu đăng nhập: `/admin/*`, `/account/*`, `/api/admin/*`, `/api/account/*`.
 *    - Chưa/chưa hợp lệ Access JWT → trang: chuyển về `/login?next=...`; API: trả 401.
 *    - USER truy cập khu vực ADMIN → trang: chuyển về trang chủ; API: trả 403.
 * 2. Bảo vệ CSRF/Origin cho mọi request thay đổi dữ liệu (POST/PATCH/PUT/DELETE) tới `/api/*`.
 *
 * Lưu ý: Proxy chỉ là lớp chặn nhanh (defense-in-depth). Mọi API quản trị VẪN kiểm tra
 * JWT + role ngay tại server bằng `requireAdmin()` (BR-15) — không tin tưởng dữ liệu từ Frontend.
 */

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const PROTECTED_API_PREFIXES = ["/api/admin", "/api/account", "/api/cart", "/api/orders"];

/** matcher phải là hằng tĩnh để Next.js phân tích tại thời điểm build. */
export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/checkout", "/api/:path*"],
};

function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: { message } }, { status });
}

/** Same-origin check: request không có `Origin` (client phi trình duyệt) được phép qua. */
function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.nextUrl.host;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // 1. CSRF/Origin guard cho request thay đổi dữ liệu.
  if (
    pathname.startsWith("/api/") &&
    !SAFE_METHODS.has(request.method) &&
    !isSameOriginRequest(request)
  ) {
    return jsonError("Yêu cầu không hợp lệ (Origin không khớp).", 403);
  }

  const isApiRequest = pathname.startsWith("/api/");
  const requiresAdmin = pathname.startsWith(PUBLIC_ADMIN_PATH) || pathname.startsWith("/api/admin");
  const requiresAuth =
    requiresAdmin ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/checkout") ||
    PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (!requiresAuth) {
    return NextResponse.next();
  }

  // 2. Xác thực Access JWT (chữ ký + hạn). Refresh Token có Path=/api/auth nên KHÔNG
  //    được gửi kèm request trang; việc làm mới token do `POST /api/auth/refresh` thực hiện.
  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const payload = accessToken ? await verifyAccessToken(accessToken) : null;

  if (!payload) {
    if (isApiRequest) {
      return jsonError("Bạn cần đăng nhập để thực hiện thao tác này.", 401);
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = ROUTES.auth.login;
    loginUrl.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(loginUrl);
  }

  if (requiresAdmin && payload.role !== "ADMIN") {
    if (isApiRequest) {
      return jsonError("Bạn không có quyền truy cập khu vực quản trị.", 403);
    }
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = ROUTES.public.home;
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}
