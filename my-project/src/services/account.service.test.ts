import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Account Service (T07 — UC16, UC17) — mock Repository/lưu ảnh, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  userRepo: {
    findUserById: vi.fn(),
    findUserByPhone: vi.fn(),
    updateUserProfile: vi.fn(),
  },
  sessionRepo: { listActiveSessionsByUser: vi.fn() },
  orderRepo: { countOrdersByStatusForUser: vi.fn() },
  orderService: { listOrders: vi.fn() },
  storage: { saveImage: vi.fn(), deleteStoredImage: vi.fn() },
}));

vi.mock("@/repositories/user.repository", () => m.userRepo);
vi.mock("@/repositories/session.repository", () => m.sessionRepo);
vi.mock("@/repositories/order.repository", () => m.orderRepo);
vi.mock("@/services/order.service", () => m.orderService);
vi.mock("@/lib/image-storage", () => m.storage);

import { getAccountOverview, listAccountSessions, updateProfile } from "@/services/account.service";
import type { UpdateProfileInput } from "@/validators/account.schema";

const USER_ID = "user-1";

function user(overrides: Record<string, unknown> = {}) {
  return {
    id: USER_ID,
    fullName: "Nguyễn Văn A",
    email: "a@example.com",
    phone: "0901234567",
    avatarUrl: null,
    passwordHash: "hashed",
    role: "USER",
    status: "ACTIVE",
    emailVerifiedAt: new Date("2026-01-01T00:00:00Z"),
    lastLoginAt: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

const PROFILE_INPUT: UpdateProfileInput = {
  fullName: "Nguyễn Văn B",
  phone: "0912345678",
  avatarUrl: undefined,
};

beforeEach(() => {
  vi.resetAllMocks();
  m.userRepo.findUserById.mockResolvedValue(user());
  m.userRepo.findUserByPhone.mockResolvedValue(null);
  m.userRepo.updateUserProfile.mockImplementation((_id, data) =>
    Promise.resolve({
      ...user(),
      fullName: data.fullName,
      phone: data.phone === undefined ? user().phone : data.phone,
      avatarUrl: data.avatarUrl === undefined ? user().avatarUrl : data.avatarUrl,
    }),
  );
  m.sessionRepo.listActiveSessionsByUser.mockResolvedValue([]);
  m.orderRepo.countOrdersByStatusForUser.mockResolvedValue(new Map());
  m.orderService.listOrders.mockResolvedValue({
    items: [],
    pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 0 },
  });
  m.storage.saveImage.mockResolvedValue("/uploads/avatars/new-avatar.png");
  m.storage.deleteStoredImage.mockResolvedValue(undefined);
});

describe("updateProfile", () => {
  it("báo 404 khi không tìm thấy tài khoản", async () => {
    m.userRepo.findUserById.mockResolvedValue(null);

    await expect(updateProfile(USER_ID, PROFILE_INPUT)).rejects.toMatchObject({ status: 404 });
    expect(m.userRepo.updateUserProfile).not.toHaveBeenCalled();
  });

  it("báo 403 khi tài khoản đã bị khóa", async () => {
    m.userRepo.findUserById.mockResolvedValue(user({ status: "LOCKED" }));

    await expect(updateProfile(USER_ID, PROFILE_INPUT)).rejects.toMatchObject({ status: 403 });
  });

  it("báo 409 khi số điện thoại đã thuộc tài khoản khác", async () => {
    m.userRepo.findUserByPhone.mockResolvedValue(user({ id: "other-user" }));

    await expect(updateProfile(USER_ID, PROFILE_INPUT)).rejects.toMatchObject({
      status: 409,
      fields: [{ field: "phone", message: expect.stringContaining("Số điện thoại") }],
    });
    expect(m.userRepo.updateUserProfile).not.toHaveBeenCalled();
  });

  it("cập nhật hồ sơ và giữ ảnh đại diện khi không gửi avatarUrl", async () => {
    const dto = await updateProfile(USER_ID, PROFILE_INPUT);

    expect(m.userRepo.updateUserProfile).toHaveBeenCalledWith(USER_ID, {
      fullName: "Nguyễn Văn B",
      phone: "0912345678",
      avatarUrl: undefined,
    });
    expect(dto.fullName).toBe("Nguyễn Văn B");
    expect(dto).not.toHaveProperty("passwordHash");
  });

  it("xóa ảnh đại diện khi gửi chuỗi rỗng", async () => {
    await updateProfile(USER_ID, { ...PROFILE_INPUT, avatarUrl: "" });

    expect(m.userRepo.updateUserProfile).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ avatarUrl: null }),
    );
  });

  it("từ chối ảnh đại diện sai định dạng (422)", async () => {
    await expect(
      updateProfile(
        USER_ID,
        { fullName: "A", phone: null },
        { buffer: Buffer.from("x"), mimeType: "application/pdf", size: 10 },
      ),
    ).rejects.toMatchObject({ status: 422, fields: [{ field: "avatar" }] });
  });

  it("từ chối ảnh đại diện vượt quá 2MB (422)", async () => {
    await expect(
      updateProfile(
        USER_ID,
        { fullName: "A", phone: null },
        { buffer: Buffer.from("x"), mimeType: "image/png", size: 3 * 1024 * 1024 },
      ),
    ).rejects.toMatchObject({ status: 422, fields: [{ field: "avatar" }] });
  });

  it("lưu ảnh đại diện xuống đĩa và cập nhật URL khi hợp lệ", async () => {
    await updateProfile(
      USER_ID,
      { fullName: "A", phone: null },
      { buffer: Buffer.from("x"), mimeType: "image/png", size: 100 },
    );

    expect(m.storage.saveImage).toHaveBeenCalledWith(
      { buffer: expect.any(Buffer), mimeType: "image/png" },
      "avatars",
    );
    expect(m.userRepo.updateUserProfile).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ avatarUrl: "/uploads/avatars/new-avatar.png" }),
    );
  });

  it("xóa tệp ảnh đại diện cũ khi tải ảnh mới thay thế", async () => {
    m.userRepo.findUserById.mockResolvedValue(
      user({ avatarUrl: "/uploads/avatars/old-avatar.png" }),
    );

    await updateProfile(
      USER_ID,
      { fullName: "A", phone: null },
      { buffer: Buffer.from("x"), mimeType: "image/png", size: 100 },
    );

    expect(m.storage.deleteStoredImage).toHaveBeenCalledWith("/uploads/avatars/old-avatar.png");
  });

  it("xóa tệp ảnh đại diện cũ khi người dùng gỡ ảnh", async () => {
    m.userRepo.findUserById.mockResolvedValue(
      user({ avatarUrl: "/uploads/avatars/old-avatar.png" }),
    );

    await updateProfile(USER_ID, { ...PROFILE_INPUT, avatarUrl: "" });

    expect(m.userRepo.updateUserProfile).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ avatarUrl: null }),
    );
    expect(m.storage.deleteStoredImage).toHaveBeenCalledWith("/uploads/avatars/old-avatar.png");
  });

  it("không xóa tệp khi hồ sơ không thay đổi ảnh đại diện", async () => {
    m.userRepo.findUserById.mockResolvedValue(
      user({ avatarUrl: "/uploads/avatars/old-avatar.png" }),
    );
    m.userRepo.updateUserProfile.mockResolvedValue(
      // Repository giữ nguyên ảnh cũ khi không gửi `avatarUrl`.
      user({ avatarUrl: "/uploads/avatars/old-avatar.png" }),
    );

    await updateProfile(USER_ID, PROFILE_INPUT);

    expect(m.storage.deleteStoredImage).not.toHaveBeenCalled();
  });
});

describe("listAccountSessions", () => {
  it("trả danh sách phiên kèm cờ isCurrent và không lộ token", async () => {
    m.sessionRepo.listActiveSessionsByUser.mockResolvedValue([
      {
        id: "s-1",
        userId: USER_ID,
        refreshTokenHash: "secret-hash",
        userAgent: "Chrome",
        ipAddress: "1.1.1.1",
        revokedAt: null,
        createdAt: new Date("2026-02-01T00:00:00Z"),
        expiresAt: new Date("2026-03-01T00:00:00Z"),
      },
    ]);

    const result = await listAccountSessions(USER_ID, "s-1");

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: "s-1", isCurrent: true, userAgent: "Chrome" });
    expect(result[0]).not.toHaveProperty("refreshTokenHash");
  });

  it("đánh dấu isCurrent = false cho phiên khác", async () => {
    m.sessionRepo.listActiveSessionsByUser.mockResolvedValue([
      {
        id: "s-2",
        userId: USER_ID,
        refreshTokenHash: "secret-hash",
        userAgent: null,
        ipAddress: null,
        revokedAt: null,
        createdAt: new Date(),
        expiresAt: new Date(),
      },
    ]);

    const result = await listAccountSessions(USER_ID, "s-1");

    expect(result[0].isCurrent).toBe(false);
  });
});

describe("getAccountOverview", () => {
  it("báo 404 khi không tìm thấy tài khoản", async () => {
    m.userRepo.findUserById.mockResolvedValue(null);

    await expect(getAccountOverview(USER_ID)).rejects.toMatchObject({ status: 404 });
  });

  it("trả tổng số đơn, thống kê theo trạng thái và đơn gần đây", async () => {
    m.orderRepo.countOrdersByStatusForUser.mockResolvedValue(
      new Map([
        ["PENDING_CONFIRMATION", 2],
        ["DELIVERED", 1],
      ]),
    );
    m.orderService.listOrders.mockResolvedValue({
      items: [{ id: "order-1", orderCode: "NS202612230001", totalAmount: 50000 }],
      pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
    });

    const overview = await getAccountOverview(USER_ID);

    expect(overview.orderStats.total).toBe(3);
    expect(overview.orderStats.byStatus.PENDING_CONFIRMATION).toBe(2);
    expect(overview.orderStats.byStatus.CANCELLED).toBe(0);
    expect(overview.recentOrders).toHaveLength(1);
    expect(overview.user.email).toBe("a@example.com");
  });
});
