import type { SessionContext } from "@/models/auth.model";

/**
 * Tiện ích đọc ngữ cảnh request phía server (IP, User-Agent, Origin).
 * Dùng cho việc ghi `user_sessions` và bảo vệ CSRF/Origin.
 */

/** Lấy IP client từ các header phổ biến của reverse proxy. */
export function getClientIp(request: Request): string | undefined {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip") ??
    undefined
  );
}

export function getUserAgent(request: Request): string | undefined {
  return request.headers.get("user-agent") ?? undefined;
}

/** Ngữ cảnh phiên (IP + User-Agent) để lưu vào `user_sessions`. */
export function getSessionContext(request: Request): SessionContext {
  return {
    userAgent: getUserAgent(request),
    ipAddress: getClientIp(request),
  };
}

/** Origin của request hiện tại (tính từ URL nếu không có header Origin). */
export function getRequestOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin) return origin;
  try {
    return new URL(request.url).origin;
  } catch {
    return "";
  }
}
