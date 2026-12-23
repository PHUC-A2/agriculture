import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "@/lib/jwt";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  process.env.JWT_ACCESS_SECRET = "test-access-secret-0123456789";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-0123456789";
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("JWT TTL", () => {
  it("giá trị TTL là số dương", () => {
    expect(ACCESS_TOKEN_TTL_SECONDS).toBeGreaterThan(0);
    expect(REFRESH_TOKEN_TTL_SECONDS).toBeGreaterThan(0);
    expect(REFRESH_TOKEN_TTL_SECONDS).toBeGreaterThan(ACCESS_TOKEN_TTL_SECONDS);
  });
});

describe("Access Token", () => {
  it("ký và xác thực thành công, giữ đúng payload", async () => {
    const token = await signAccessToken({ sub: "u1", role: "ADMIN", sessionId: "s1" });
    const payload = await verifyAccessToken(token);
    expect(payload?.sub).toBe("u1");
    expect(payload?.role).toBe("ADMIN");
    expect(payload?.sessionId).toBe("s1");
  });

  it("trả về null khi token sai định dạng", async () => {
    expect(await verifyAccessToken("khong-phai-token")).toBeNull();
  });

  it("trả về null khi token bị chỉnh sửa", async () => {
    const token = await signAccessToken({ sub: "u1", role: "USER", sessionId: "s1" });
    const tampered = `${token.slice(0, -2)}xx`;
    expect(await verifyAccessToken(tampered)).toBeNull();
  });

  it("từ chối refresh token khi xác thực bằng access secret", async () => {
    const refresh = await signRefreshToken({ sub: "u1", sessionId: "s1", type: "refresh" });
    expect(await verifyAccessToken(refresh)).toBeNull();
  });
});

describe("Refresh Token", () => {
  it("ký và xác thực thành công với type = refresh", async () => {
    const token = await signRefreshToken({ sub: "u1", sessionId: "s2", type: "refresh" });
    const payload = await verifyRefreshToken(token);
    expect(payload?.sub).toBe("u1");
    expect(payload?.sessionId).toBe("s2");
    expect(payload?.type).toBe("refresh");
  });

  it("từ chối access token khi xác thực bằng refresh secret", async () => {
    const access = await signAccessToken({ sub: "u1", role: "USER", sessionId: "s1" });
    expect(await verifyRefreshToken(access)).toBeNull();
  });
});
