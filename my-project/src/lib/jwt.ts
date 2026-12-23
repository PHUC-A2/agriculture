import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { getEnv, parseDurationToSeconds, requireEnv } from "@/lib/env";

/**
 * JWT (theo pttkht.md mục VII):
 * - Access Token: 15 phút, payload { sub, role, sessionId, iat, exp }
 * - Refresh Token: 7 ngày, payload { sub, sessionId, type: "refresh", iat, exp }
 */

export const ACCESS_TOKEN_TTL_SECONDS = parseDurationToSeconds(
  getEnv("JWT_ACCESS_EXPIRES_IN") ?? "15m",
  900,
);

export const REFRESH_TOKEN_TTL_SECONDS = parseDurationToSeconds(
  getEnv("JWT_REFRESH_EXPIRES_IN") ?? "7d",
  604800,
);

export type AccessTokenPayload = {
  sub: string;
  role: "ADMIN" | "USER";
  sessionId: string;
};

export type RefreshTokenPayload = {
  sub: string;
  sessionId: string;
  type: "refresh";
};

function getSecret(kind: "access" | "refresh"): Uint8Array {
  const key = kind === "access" ? "JWT_ACCESS_SECRET" : "JWT_REFRESH_SECRET";
  return new TextEncoder().encode(requireEnv(key));
}

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({ role: payload.role, sessionId: payload.sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(getSecret("access"));
}

export async function signRefreshToken(payload: RefreshTokenPayload): Promise<string> {
  return new SignJWT({ sessionId: payload.sessionId, type: payload.type })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TOKEN_TTL_SECONDS}s`)
    .sign(getSecret("refresh"));
}

async function verify<T>(token: string, kind: "access" | "refresh"): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(kind));
    return payload as JWTPayload & T;
  } catch {
    return null;
  }
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
  const payload = await verify<AccessTokenPayload>(token, "access");
  if (!payload?.sub || !payload.role || !payload.sessionId) return null;
  return payload;
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload | null> {
  const payload = await verify<RefreshTokenPayload>(token, "refresh");
  if (!payload?.sub || !payload.sessionId || payload.type !== "refresh") return null;
  return payload;
}
