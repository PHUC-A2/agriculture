import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_SECONDS } from "@/lib/jwt";

/**
 * Quy định Cookie (pttkht.md mục 7.2):
 * | Thuộc tính | Access Token | Refresh Token |
 * | HttpOnly   | true         | true          |
 * | Secure     | production   | production    |
 * | SameSite   | Lax          | Lax           |
 * | Path       | /            | /api/auth     |
 * | Max-Age    | 900s         | 604800s       |
 */

export const ACCESS_COOKIE_NAME = "la_access_token";
export const REFRESH_COOKIE_NAME = "la_refresh_token";

export const ACCESS_COOKIE_PATH = "/";
export const REFRESH_COOKIE_PATH = "/api/auth";

type CookieKind = "access" | "refresh";

function baseOptions(kind: CookieKind) {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax" as const,
    path: kind === "access" ? ACCESS_COOKIE_PATH : REFRESH_COOKIE_PATH,
  };
}

export function setAuthCookies(
  response: NextResponse,
  tokens: { accessToken: string; refreshToken: string },
): NextResponse {
  response.cookies.set(ACCESS_COOKIE_NAME, tokens.accessToken, {
    ...baseOptions("access"),
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
  });
  response.cookies.set(REFRESH_COOKIE_NAME, tokens.refreshToken, {
    ...baseOptions("refresh"),
    maxAge: REFRESH_TOKEN_TTL_SECONDS,
  });
  return response;
}

export function clearAuthCookies(response: NextResponse): NextResponse {
  response.cookies.set(ACCESS_COOKIE_NAME, "", { ...baseOptions("access"), maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE_NAME, "", { ...baseOptions("refresh"), maxAge: 0 });
  return response;
}

export async function readAccessToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(ACCESS_COOKIE_NAME)?.value;
}

export async function readRefreshToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(REFRESH_COOKIE_NAME)?.value;
}
