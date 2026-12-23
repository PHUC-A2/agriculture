import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Auth Service (T03 — UC01–UC06) — không kết nối MySQL/SMTP thật. */
const m = vi.hoisted(() => {
  const prisma = {
    user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    userSession: { create: vi.fn(), updateMany: vi.fn() },
    emailVerificationToken: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn(),
    },
    passwordResetToken: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn(),
    },
    systemLog: { create: vi.fn() },
  };
  return {
    prisma,
    email: { sendVerificationEmail: vi.fn(), sendPasswordResetEmail: vi.fn() },
    password: { hashPassword: vi.fn(), verifyPassword: vi.fn() },
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: m.prisma, default: m.prisma }));
vi.mock("@/lib/email", () => ({ ...m.email, isEmailConfigured: () => true }));
vi.mock("@/lib/password", () => ({ ...m.password }));

import { hashToken } from "@/lib/tokens";
import {
  changePassword,
  getProfile,
  loginUser,
  logoutUser,
  registerUser,
  requestPasswordReset,
  resendVerificationEmail,
  resetPassword,
  verifyEmail,
} from "@/services/auth.service";

const ORIGINAL_ENV = { ...process.env };

type UserRow = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  passwordHash: string;
  avatarUrl: string | null;
  role: "ADMIN" | "USER";
  status: "ACTIVE" | "LOCKED";
  emailVerifiedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

function userRow(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: "user-1",
    fullName: "Nguyễn Văn A",
    email: "user@nongsan.vn",
    phone: null,
    passwordHash: "hashed:MatKhau123",
    avatarUrl: null,
    role: "USER",
    status: "ACTIVE",
    emailVerifiedAt: new Date("2026-01-01T00:00:00Z"),
    lastLoginAt: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  process.env.JWT_ACCESS_SECRET = "test-access-secret-0123456789";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-0123456789";

  m.password.hashPassword.mockImplementation(async (pw: string) => `hashed:${pw}`);
  m.password.verifyPassword.mockImplementation(
    async (hash: string, pw: string) => hash === `hashed:${pw}`,
  );
  m.email.sendVerificationEmail.mockResolvedValue(undefined);
  m.email.sendPasswordResetEmail.mockResolvedValue(undefined);

  m.prisma.user.findUnique.mockResolvedValue(null);
  m.prisma.user.create.mockImplementation(async ({ data }: { data: Partial<UserRow> }) =>
    userRow({ ...data, emailVerifiedAt: data.emailVerifiedAt ?? null }),
  );
  m.prisma.user.update.mockImplementation(async ({ data }: { data: Partial<UserRow> }) =>
    userRow(data),
  );
  m.prisma.userSession.create.mockResolvedValue({});
  m.prisma.userSession.updateMany.mockResolvedValue({ count: 1 });
  m.prisma.emailVerificationToken.create.mockResolvedValue({});
  m.prisma.emailVerificationToken.findUnique.mockResolvedValue(null);
  m.prisma.emailVerificationToken.update.mockResolvedValue({});
  m.prisma.emailVerificationToken.updateMany.mockResolvedValue({ count: 0 });
  m.prisma.emailVerificationToken.count.mockResolvedValue(0);
  m.prisma.passwordResetToken.create.mockResolvedValue({});
  m.prisma.passwordResetToken.findUnique.mockResolvedValue(null);
  m.prisma.passwordResetToken.update.mockResolvedValue({});
  m.prisma.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
  m.prisma.passwordResetToken.count.mockResolvedValue(0);
  m.prisma.systemLog.create.mockResolvedValue({});
});

const validRegister = {
  fullName: "Nguyễn Văn A",
  email: "User@NongSan.vn",
  phone: undefined,
  password: "MatKhau123",
  confirmPassword: "MatKhau123",
};

describe("registerUser (UC01)", () => {
  it("chặn email đã tồn tại với 409", async () => {
    m.prisma.user.findUnique.mockResolvedValue({ id: "existing" });
    await expect(registerUser(validRegister)).rejects.toMatchObject({
      status: 409,
      fields: [{ field: "email", message: "Email này đã được sử dụng." }],
    });
  });

  it("chặn số điện thoại đã tồn tại với 409", async () => {
    m.prisma.user.findUnique
      .mockResolvedValueOnce(null) // email chưa tồn tại
      .mockResolvedValueOnce({ id: "existing" }); // phone đã tồn tại
    await expect(registerUser({ ...validRegister, phone: "0912345678" })).rejects.toMatchObject({
      status: 409,
      fields: [{ field: "phone", message: "Số điện thoại này đã được sử dụng." }],
    });
  });

  it("tạo user role USER, chưa xác minh email, chuẩn hóa email và chỉ lưu hash OTP", async () => {
    const result = await registerUser(validRegister);

    const created = m.prisma.user.create.mock.calls[0][0].data;
    expect(created.role).toBe("USER");
    expect(created.status).toBe("ACTIVE");
    expect(created.emailVerifiedAt).toBeNull();
    expect(created.email).toBe("user@nongsan.vn");
    expect(created.passwordHash).toBe("hashed:MatKhau123");

    const token = m.prisma.emailVerificationToken.create.mock.calls[0][0].data;
    expect(token.tokenHash).toBe(hashToken(result.verificationToken ?? ""));
    expect(result.verificationToken).toMatch(/^\d{6}$/);
    expect(result.verificationEmailSent).toBe(true);
    expect(result.user.emailVerified).toBe(false);
  });

  it("vẫn tạo tài khoản khi gửi email thất bại (có thể gửi lại)", async () => {
    m.email.sendVerificationEmail.mockRejectedValue(new Error("SMTP lỗi"));
    const result = await registerUser(validRegister);
    expect(result.verificationEmailSent).toBe(false);
    expect(m.prisma.user.create).toHaveBeenCalledTimes(1);
  });
});

describe("verifyEmail (UC02)", () => {
  function tokenRecord(overrides: Record<string, unknown> = {}) {
    return {
      id: "token-1",
      userId: "user-1",
      tokenHash: "hash",
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
      createdAt: new Date(),
      ...overrides,
    };
  }

  it("báo 400 khi không tìm thấy tài khoản", async () => {
    m.prisma.user.findUnique.mockResolvedValue(null);
    await expect(verifyEmail({ email: "user@nongsan.vn", token: "123456" })).rejects.toMatchObject({
      status: 400,
    });
  });

  it("báo 400 khi mã không khớp", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ emailVerifiedAt: null }));
    m.prisma.emailVerificationToken.findUnique.mockResolvedValue(null);
    await expect(verifyEmail({ email: "user@nongsan.vn", token: "000000" })).rejects.toMatchObject({
      status: 400,
    });
  });

  it("báo 400 khi mã đã được sử dụng", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ emailVerifiedAt: null }));
    m.prisma.emailVerificationToken.findUnique.mockResolvedValue(
      tokenRecord({ usedAt: new Date() }),
    );
    await expect(verifyEmail({ email: "user@nongsan.vn", token: "123456" })).rejects.toMatchObject({
      status: 400,
    });
  });

  it("báo 400 khi mã hết hạn", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ emailVerifiedAt: null }));
    m.prisma.emailVerificationToken.findUnique.mockResolvedValue(
      tokenRecord({ expiresAt: new Date(Date.now() - 1000) }),
    );
    await expect(verifyEmail({ email: "user@nongsan.vn", token: "123456" })).rejects.toMatchObject({
      status: 400,
    });
  });

  it("xác minh thành công: đánh dấu token đã dùng và ghi emailVerifiedAt", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ emailVerifiedAt: null }));
    m.prisma.emailVerificationToken.findUnique.mockResolvedValue(tokenRecord());

    const user = await verifyEmail({ email: "user@nongsan.vn", token: "123456" });

    expect(m.prisma.emailVerificationToken.update).toHaveBeenCalledTimes(1);
    expect(m.prisma.user.update).toHaveBeenCalledTimes(1);
    expect(m.prisma.emailVerificationToken.updateMany).toHaveBeenCalledTimes(1);
    expect(user.emailVerified).toBe(true);
  });

  it("trả về thành công (idempotent) khi email đã được xác minh trước đó", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    const user = await verifyEmail({ email: "user@nongsan.vn", token: "123456" });
    expect(user.emailVerified).toBe(true);
    expect(m.prisma.emailVerificationToken.update).not.toHaveBeenCalled();
  });
});

describe("resendVerificationEmail (UC02)", () => {
  it("báo 404 khi không tìm thấy tài khoản", async () => {
    await expect(resendVerificationEmail({ email: "user@nongsan.vn" })).rejects.toMatchObject({
      status: 404,
    });
  });

  it("báo 409 khi tài khoản đã xác minh", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    await expect(resendVerificationEmail({ email: "user@nongsan.vn" })).rejects.toMatchObject({
      status: 409,
    });
  });

  it("báo 429 khi vượt giới hạn gửi lại trong 1 giờ", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ emailVerifiedAt: null }));
    m.prisma.emailVerificationToken.count.mockResolvedValue(5);
    await expect(resendVerificationEmail({ email: "user@nongsan.vn" })).rejects.toMatchObject({
      status: 429,
    });
    expect(m.prisma.emailVerificationToken.create).not.toHaveBeenCalled();
  });

  it("vô hiệu hóa mã cũ và phát hành mã mới khi hợp lệ", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ emailVerifiedAt: null }));
    const result = await resendVerificationEmail({ email: "user@nongsan.vn" });
    expect(m.prisma.emailVerificationToken.updateMany).toHaveBeenCalledTimes(1);
    expect(m.prisma.emailVerificationToken.create).toHaveBeenCalledTimes(1);
    expect(result.emailSent).toBe(true);
  });
});

describe("loginUser (UC03)", () => {
  it("báo 401 khi email không tồn tại (không tiết lộ email có tồn tại hay không)", async () => {
    m.prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      loginUser({ email: "khong-ton-tai@nongsan.vn", password: "MatKhau123" }),
    ).rejects.toMatchObject({ status: 401, message: "Email hoặc mật khẩu không đúng." });
  });

  it("báo 401 cùng thông báo khi sai mật khẩu", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    await expect(
      loginUser({ email: "user@nongsan.vn", password: "SaiMatKhau1" }),
    ).rejects.toMatchObject({ status: 401, message: "Email hoặc mật khẩu không đúng." });
  });

  it("chặn tài khoản LOCKED với 403", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ status: "LOCKED" }));
    await expect(
      loginUser({ email: "user@nongsan.vn", password: "MatKhau123" }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("chặn tài khoản chưa xác minh email với 403", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ emailVerifiedAt: null }));
    await expect(
      loginUser({ email: "user@nongsan.vn", password: "MatKhau123" }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("đăng nhập USER thành công: tạo phiên, cập nhật lastLoginAt, redirect về trang chủ", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    const result = await loginUser(
      { email: "user@nongsan.vn", password: "MatKhau123" },
      { userAgent: "vitest", ipAddress: "127.0.0.1" },
    );

    expect(m.prisma.userSession.create).toHaveBeenCalledTimes(1);
    expect(m.prisma.user.update).toHaveBeenCalledTimes(1);
    expect(result.redirectTo).toBe("/");
    expect(result.tokens.accessToken).toBeTruthy();
    expect(result.tokens.refreshToken).toBeTruthy();
    expect(m.prisma.systemLog.create).not.toHaveBeenCalled();
  });

  it("đăng nhập ADMIN thành công: redirect về dashboard và ghi system_logs", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow({ id: "admin-1", role: "ADMIN" }));
    const result = await loginUser({ email: "user@nongsan.vn", password: "MatKhau123" });
    expect(result.redirectTo).toBe("/admin/dashboard");
    expect(m.prisma.systemLog.create).toHaveBeenCalledTimes(1);
  });
});

describe("logoutUser (UC04)", () => {
  it("thu hồi phiên và ghi log khi ADMIN đăng xuất", async () => {
    const { signRefreshToken } = await import("@/lib/jwt");
    const token = await signRefreshToken({ sub: "admin-1", sessionId: "s1", type: "refresh" });
    m.prisma.user.findUnique.mockResolvedValue(userRow({ id: "admin-1", role: "ADMIN" }));

    const result = await logoutUser(token);

    expect(result.revoked).toBe(true);
    expect(m.prisma.systemLog.create).toHaveBeenCalledTimes(1);
  });

  it("không ghi log khi USER đăng xuất", async () => {
    const { signRefreshToken } = await import("@/lib/jwt");
    const token = await signRefreshToken({ sub: "user-1", sessionId: "s1", type: "refresh" });
    m.prisma.user.findUnique.mockResolvedValue(userRow());

    const result = await logoutUser(token);

    expect(result.revoked).toBe(true);
    expect(m.prisma.systemLog.create).not.toHaveBeenCalled();
  });
});

describe("getProfile (UC04)", () => {
  it("báo 404 khi không tìm thấy tài khoản", async () => {
    await expect(getProfile("user-1")).rejects.toMatchObject({ status: 404 });
  });

  it("trả về DTO không chứa passwordHash", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    const profile = await getProfile("user-1");
    expect(profile).not.toHaveProperty("passwordHash");
    expect(profile.email).toBe("user@nongsan.vn");
  });
});

describe("requestPasswordReset (UC05)", () => {
  it("không tiết lộ khi email không tồn tại", async () => {
    const result = await requestPasswordReset({ email: "khong-ton-tai@nongsan.vn" });
    expect(result.emailSent).toBe(false);
    expect(m.prisma.passwordResetToken.create).not.toHaveBeenCalled();
  });

  it("phát hành token mới (chỉ lưu hash) và gửi email khi email tồn tại", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    const result = await requestPasswordReset({ email: "user@nongsan.vn" });

    const created = m.prisma.passwordResetToken.create.mock.calls[0][0].data;
    expect(created.tokenHash).toBe(hashToken(result.resetToken ?? ""));
    expect(created.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(m.prisma.passwordResetToken.updateMany).toHaveBeenCalledTimes(1);
    expect(m.email.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
  });

  it("không phát hành token khi vượt giới hạn", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    m.prisma.passwordResetToken.count.mockResolvedValue(5);
    const result = await requestPasswordReset({ email: "user@nongsan.vn" });
    expect(result.emailSent).toBe(false);
    expect(m.prisma.passwordResetToken.create).not.toHaveBeenCalled();
  });
});

describe("resetPassword (UC05)", () => {
  function resetRecord(overrides: Record<string, unknown> = {}) {
    return {
      id: "reset-1",
      userId: "user-1",
      tokenHash: "hash",
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
      createdAt: new Date(),
      ...overrides,
    };
  }

  it("báo 400 khi token không tồn tại", async () => {
    await expect(
      resetPassword({ token: "abc", password: "MatKhau456", confirmPassword: "MatKhau456" }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("báo 400 khi token đã dùng", async () => {
    m.prisma.passwordResetToken.findUnique.mockResolvedValue(resetRecord({ usedAt: new Date() }));
    await expect(
      resetPassword({ token: "abc", password: "MatKhau456", confirmPassword: "MatKhau456" }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("báo 400 khi token hết hạn", async () => {
    m.prisma.passwordResetToken.findUnique.mockResolvedValue(
      resetRecord({ expiresAt: new Date(Date.now() - 1000) }),
    );
    await expect(
      resetPassword({ token: "abc", password: "MatKhau456", confirmPassword: "MatKhau456" }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("đặt lại thành công: cập nhật mật khẩu, đánh dấu token đã dùng, thu hồi toàn bộ phiên", async () => {
    m.prisma.passwordResetToken.findUnique.mockResolvedValue(resetRecord());
    m.prisma.user.findUnique.mockResolvedValue(userRow());

    await resetPassword({ token: "abc", password: "MatKhau456", confirmPassword: "MatKhau456" });

    expect(m.prisma.user.update.mock.calls[0][0].data.passwordHash).toBe("hashed:MatKhau456");
    expect(m.prisma.passwordResetToken.update).toHaveBeenCalledTimes(1);
    expect(m.prisma.userSession.updateMany).toHaveBeenCalledTimes(1);
  });
});

describe("changePassword (UC06)", () => {
  it("báo 404 khi không tìm thấy tài khoản", async () => {
    await expect(
      changePassword("user-1", {
        currentPassword: "MatKhau123",
        newPassword: "MatKhau456",
        confirmPassword: "MatKhau456",
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("báo lỗi field currentPassword khi mật khẩu hiện tại sai", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    await expect(
      changePassword("user-1", {
        currentPassword: "SaiMatKhau1",
        newPassword: "MatKhau456",
        confirmPassword: "MatKhau456",
      }),
    ).rejects.toMatchObject({
      status: 400,
      fields: [{ field: "currentPassword", message: "Mật khẩu hiện tại không đúng." }],
    });
  });

  it("từ chối khi mật khẩu mới trùng mật khẩu cũ", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    await expect(
      changePassword("user-1", {
        currentPassword: "MatKhau123",
        newPassword: "MatKhau123",
        confirmPassword: "MatKhau123",
      }),
    ).rejects.toMatchObject({
      status: 400,
      fields: [{ field: "newPassword", message: "Mật khẩu mới không được trùng mật khẩu hiện tại." }],
    });
  });

  it("đổi mật khẩu thành công và thu hồi mọi phiên", async () => {
    m.prisma.user.findUnique.mockResolvedValue(userRow());
    m.prisma.userSession.updateMany.mockResolvedValue({ count: 3 });

    const result = await changePassword("user-1", {
      currentPassword: "MatKhau123",
      newPassword: "MatKhau456",
      confirmPassword: "MatKhau456",
    });

    expect(m.prisma.user.update.mock.calls[0][0].data.passwordHash).toBe("hashed:MatKhau456");
    expect(result.revokedSessions).toBe(3);
  });
});
