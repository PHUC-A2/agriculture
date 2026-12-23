import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Unit test cho Session Service (T03.2) — không kết nối MySQL thật.
 * `restoreMocks` của Vitest sẽ xoá implementation trước mỗi test nên ta thiết lập lại trong beforeEach.
 */
const m = vi.hoisted(() => {
  const prisma = {
    userSession: {
      create: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  };
  return { prisma };
});

vi.mock("@/lib/prisma", () => ({ prisma: m.prisma, default: m.prisma }));

import { hashToken } from "@/lib/tokens";
import { signRefreshToken, verifyAccessToken, verifyRefreshToken } from "@/lib/jwt";
import {
  issueSessionTokens,
  redirectPathForRole,
  revokeSessionByRefreshToken,
  rotateSessionTokens,
} from "@/services/session.service";

const ORIGINAL_ENV = { ...process.env };

const activeUser = {
  id: "user-1",
  fullName: "Nguyễn Văn A",
  email: "user@nongsan.vn",
  phone: null,
  passwordHash: "hashed:MatKhau123",
  avatarUrl: null,
  role: "USER" as const,
  status: "ACTIVE" as const,
  emailVerifiedAt: new Date("2026-01-01T00:00:00Z"),
  lastLoginAt: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  process.env.JWT_ACCESS_SECRET = "test-access-secret-0123456789";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-0123456789";

  m.prisma.userSession.create.mockResolvedValue({});
  m.prisma.userSession.findUnique.mockResolvedValue(null);
  m.prisma.userSession.updateMany.mockResolvedValue({ count: 0 });
  m.prisma.user.findUnique.mockResolvedValue(activeUser);
});

describe("redirectPathForRole", () => {
  it("ADMIN → /admin/dashboard", () => {
    expect(redirectPathForRole("ADMIN")).toBe("/admin/dashboard");
  });

  it("USER → trang chủ", () => {
    expect(redirectPathForRole("USER")).toBe("/");
  });
});

describe("issueSessionTokens", () => {
  it("tạo phiên, lưu hash refresh token và trả cặp token hợp lệ", async () => {
    const session = await issueSessionTokens(activeUser, {
      userAgent: "vitest",
      ipAddress: "127.0.0.1",
    });

    expect(m.prisma.userSession.create).toHaveBeenCalledTimes(1);
    const created = m.prisma.userSession.create.mock.calls[0][0].data;
    // Database chỉ lưu hash, không lưu token gốc.
    expect(created.refreshTokenHash).toBe(hashToken(session.refreshToken));
    expect(created.userAgent).toBe("vitest");
    expect(created.ipAddress).toBe("127.0.0.1");
    expect(created.expiresAt.getTime()).toBeGreaterThan(Date.now());

    expect((await verifyAccessToken(session.accessToken))?.role).toBe("USER");
    expect((await verifyRefreshToken(session.refreshToken))?.sessionId).toBe(session.sessionId);
  });
});

describe("rotateSessionTokens", () => {
  it("ném 401 khi không có refresh token", async () => {
    await expect(rotateSessionTokens(undefined)).rejects.toMatchObject({ status: 401 });
  });

  it("ném 401 khi refresh token sai định dạng", async () => {
    await expect(rotateSessionTokens("khong-phai-token")).rejects.toMatchObject({ status: 401 });
  });

  it("ném 401 khi không tìm thấy phiên", async () => {
    const token = await signRefreshToken({ sub: "user-1", sessionId: "s1", type: "refresh" });
    m.prisma.userSession.findUnique.mockResolvedValue(null);
    await expect(rotateSessionTokens(token)).rejects.toMatchObject({ status: 401 });
  });

  it("thu hồi toàn bộ phiên khi refresh token cũ bị dùng lại", async () => {
    const token = await signRefreshToken({ sub: "user-1", sessionId: "s1", type: "refresh" });
    m.prisma.userSession.findUnique.mockResolvedValue({
      id: "s1",
      userId: "user-1",
      refreshTokenHash: hashToken("token-khac"),
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    m.prisma.userSession.updateMany.mockResolvedValue({ count: 2 });

    await expect(rotateSessionTokens(token)).rejects.toMatchObject({ status: 401 });
    expect(m.prisma.userSession.updateMany).toHaveBeenCalledTimes(1);
  });

  it("ném 403 khi tài khoản không còn ACTIVE", async () => {
    const token = await signRefreshToken({ sub: "user-1", sessionId: "s1", type: "refresh" });
    m.prisma.userSession.findUnique.mockResolvedValue({
      id: "s1",
      userId: "user-1",
      refreshTokenHash: hashToken(token),
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    m.prisma.user.findUnique.mockResolvedValue({ ...activeUser, status: "LOCKED" });

    await expect(rotateSessionTokens(token)).rejects.toMatchObject({ status: 403 });
  });

  it("ném 409 khi phiên vừa được làm mới ở nơi khác", async () => {
    const token = await signRefreshToken({ sub: "user-1", sessionId: "s1", type: "refresh" });
    m.prisma.userSession.findUnique.mockResolvedValue({
      id: "s1",
      userId: "user-1",
      refreshTokenHash: hashToken(token),
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    m.prisma.userSession.updateMany.mockResolvedValue({ count: 0 });

    await expect(rotateSessionTokens(token)).rejects.toMatchObject({ status: 409 });
  });

  it("rotate thành công: cập nhật theo hash cũ và trả token mới", async () => {
    const token = await signRefreshToken({ sub: "user-1", sessionId: "s1", type: "refresh" });
    const oldHash = hashToken(token);
    m.prisma.userSession.findUnique.mockResolvedValue({
      id: "s1",
      userId: "user-1",
      refreshTokenHash: oldHash,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    m.prisma.userSession.updateMany.mockResolvedValue({ count: 1 });

    const session = await rotateSessionTokens(token);

    const updateArgs = m.prisma.userSession.updateMany.mock.calls[0][0];
    expect(updateArgs.where.refreshTokenHash).toBe(oldHash);
    expect(updateArgs.data.refreshTokenHash).toBe(hashToken(session.refreshToken));
    expect(session.refreshTokenHash).toBe(hashToken(session.refreshToken));
    expect((await verifyAccessToken(session.accessToken))?.sessionId).toBe("s1");
  });
});

describe("revokeSessionByRefreshToken", () => {
  it("trả revoked=false khi thiếu token", async () => {
    expect(await revokeSessionByRefreshToken(null)).toEqual({ revoked: false, userId: null });
  });

  it("thu hồi phiên và trả về userId khi token hợp lệ", async () => {
    const token = await signRefreshToken({ sub: "user-1", sessionId: "s1", type: "refresh" });
    m.prisma.userSession.updateMany.mockResolvedValue({ count: 1 });

    expect(await revokeSessionByRefreshToken(token)).toEqual({ revoked: true, userId: "user-1" });
  });
});
