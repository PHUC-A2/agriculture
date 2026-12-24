import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Admin Customer Service (T09.3 — UC23) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  orderRepo: {
    countOrdersForUser: vi.fn(),
    countOrdersByStatusForUser: vi.fn(),
    listOrdersByUser: vi.fn(),
    sumPaidAmountForUser: vi.fn(),
  },
  sessionRepo: { revokeAllSessionsForUser: vi.fn() },
  systemLogRepo: { createSystemLog: vi.fn() },
  userRepo: {
    deleteCustomerAccount: vi.fn(),
    findUserByEmail: vi.fn(),
    findUserById: vi.fn(),
    findUserByPhone: vi.fn(),
    listCustomersAdmin: vi.fn(),
    updateCustomerAccount: vi.fn(),
    updateUserStatus: vi.fn(),
  },
  orderService: { toOrderSummaryDto: vi.fn() },
}));

vi.mock("@/repositories/order.repository", () => m.orderRepo);
vi.mock("@/repositories/session.repository", () => m.sessionRepo);
vi.mock("@/repositories/system-log.repository", () => m.systemLogRepo);
vi.mock("@/repositories/user.repository", () => m.userRepo);
vi.mock("@/services/order.service", () => m.orderService);

import {
  deleteAdminCustomer,
  getAdminCustomerDetail,
  listAdminCustomers,
  updateAdminCustomer,
  updateCustomerStatus,
} from "@/services/admin-customer.service";

const ADMIN_ID = "admin-1";
const USER_ID = "user-1";

function user(overrides: Record<string, unknown> = {}) {
  return {
    id: USER_ID,
    fullName: "Nguyễn Văn A",
    email: "a@example.com",
    phone: "0901234567",
    avatarUrl: null,
    role: "USER",
    status: "ACTIVE",
    emailVerifiedAt: new Date("2026-12-01T00:00:00Z"),
    lastLoginAt: new Date("2026-12-22T00:00:00Z"),
    createdAt: new Date("2026-11-01T00:00:00Z"),
    ...overrides,
  };
}

function customerRow(overrides: Record<string, unknown> = {}) {
  const { _count, ...rest } = overrides;
  return {
    id: USER_ID,
    fullName: "Nguyễn Văn A",
    email: "a@example.com",
    phone: "0901234567",
    avatarUrl: null,
    status: "ACTIVE",
    emailVerifiedAt: new Date("2026-12-01T00:00:00Z"),
    lastLoginAt: new Date("2026-12-22T00:00:00Z"),
    createdAt: new Date("2026-11-01T00:00:00Z"),
    _count: _count ?? { orders: 3 },
    ...rest,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.userRepo.findUserById.mockResolvedValue(user());
  m.userRepo.findUserByEmail.mockResolvedValue(null);
  m.userRepo.findUserByPhone.mockResolvedValue(null);
  m.userRepo.listCustomersAdmin.mockResolvedValue({ items: [customerRow()], total: 1 });
  m.userRepo.updateCustomerAccount.mockResolvedValue(user());
  m.userRepo.updateUserStatus.mockResolvedValue(user());
  m.userRepo.deleteCustomerAccount.mockResolvedValue(undefined);
  m.orderRepo.countOrdersForUser.mockResolvedValue(0);
  m.orderRepo.countOrdersByStatusForUser.mockResolvedValue(
    new Map([
      ["PENDING_CONFIRMATION", 1],
      ["DELIVERED", 2],
    ]),
  );
  m.orderRepo.sumPaidAmountForUser.mockResolvedValue(BigInt(750000));
  m.orderRepo.listOrdersByUser.mockResolvedValue({ items: [], total: 0 });
  m.sessionRepo.revokeAllSessionsForUser.mockResolvedValue(3);
  m.orderService.toOrderSummaryDto.mockImplementation((order: { id: string }) => ({ id: order.id }));
});

describe("listAdminCustomers", () => {
  it("trả danh sách khách hàng kèm số đơn và trạng thái xác minh email", async () => {
    const result = await listAdminCustomers({ page: 1, pageSize: 10 });

    expect(result.items[0]).toMatchObject({
      fullName: "Nguyễn Văn A",
      emailVerified: true,
      orderCount: 3,
    });
    expect(result.pagination).toEqual({ page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });
  });
});

describe("getAdminCustomerDetail", () => {
  it("báo 404 khi người dùng không tồn tại", async () => {
    m.userRepo.findUserById.mockResolvedValue(null);

    await expect(getAdminCustomerDetail("user-x")).rejects.toMatchObject({ status: 404 });
  });

  it("báo 404 khi tài khoản không phải khách hàng (role khác USER)", async () => {
    m.userRepo.findUserById.mockResolvedValue(user({ role: "ADMIN" }));

    await expect(getAdminCustomerDetail(USER_ID)).rejects.toMatchObject({ status: 404 });
  });

  it("trả hồ sơ kèm thống kê đơn theo trạng thái và tổng chi", async () => {
    const detail = await getAdminCustomerDetail(USER_ID);

    expect(detail.orderStats.total).toBe(3);
    expect(detail.orderStats.byStatus.PENDING_CONFIRMATION).toBe(1);
    expect(detail.orderStats.byStatus.DELIVERED).toBe(2);
    expect(detail.orderStats.byStatus.CANCELLED).toBe(0);
    expect(detail.orderStats.totalSpent).toBe(750000);
    expect(m.orderRepo.listOrdersByUser).toHaveBeenCalledWith(
      expect.objectContaining({ userId: USER_ID, page: 1, pageSize: 5 }),
    );
  });
});

describe("updateCustomerStatus", () => {
  it("chặn khóa/mở khóa tài khoản không phải khách hàng (403)", async () => {
    m.userRepo.findUserById.mockResolvedValue(user({ role: "ADMIN" }));

    await expect(
      updateCustomerStatus(ADMIN_ID, USER_ID, { status: "LOCKED" }),
    ).rejects.toMatchObject({ status: 403 });
    expect(m.userRepo.updateUserStatus).not.toHaveBeenCalled();
  });

  it("khóa tài khoản: thu hồi toàn bộ phiên (BR-16) và ghi nhật ký", async () => {
    const result = await updateCustomerStatus(ADMIN_ID, USER_ID, { status: "LOCKED" });

    expect(result).toEqual({ id: USER_ID, status: "LOCKED", revokedSessions: 3 });
    expect(m.sessionRepo.revokeAllSessionsForUser).toHaveBeenCalledWith(USER_ID);
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "LOCK_CUSTOMER" }),
    );
  });

  it("mở khóa tài khoản: không thu hồi phiên và ghi nhật ký", async () => {
    const result = await updateCustomerStatus(ADMIN_ID, USER_ID, { status: "ACTIVE" });

    expect(result).toEqual({ id: USER_ID, status: "ACTIVE", revokedSessions: 0 });
    expect(m.sessionRepo.revokeAllSessionsForUser).not.toHaveBeenCalled();
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UNLOCK_CUSTOMER" }),
    );
  });
});

describe("updateAdminCustomer", () => {
  it("chặn sửa tài khoản không phải khách hàng (403)", async () => {
    m.userRepo.findUserById.mockResolvedValue(user({ role: "ADMIN" }));

    await expect(
      updateAdminCustomer(ADMIN_ID, USER_ID, {
        fullName: "Nguyễn Văn A",
        email: "a@example.com",
        phone: "",
      }),
    ).rejects.toMatchObject({ status: 403 });
    expect(m.userRepo.updateCustomerAccount).not.toHaveBeenCalled();
  });

  it("cập nhật họ tên/SĐT, không đổi email ⇒ không buộc xác minh lại", async () => {
    await updateAdminCustomer(ADMIN_ID, USER_ID, {
      fullName: "Nguyễn Văn B",
      email: "a@example.com",
      phone: "0909999888",
    });

    expect(m.userRepo.updateCustomerAccount).toHaveBeenCalledWith(USER_ID, {
      fullName: "Nguyễn Văn B",
      email: "a@example.com",
      phone: "0909999888",
      resetEmailVerification: false,
    });
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE_CUSTOMER" }),
    );
  });

  it("đổi email ⇒ buộc xác minh lại và ghi nhật ký", async () => {
    await updateAdminCustomer(ADMIN_ID, USER_ID, {
      fullName: "Nguyễn Văn A",
      email: "moi@example.com",
      phone: undefined,
    });

    expect(m.userRepo.updateCustomerAccount).toHaveBeenCalledWith(USER_ID, {
      fullName: "Nguyễn Văn A",
      email: "moi@example.com",
      phone: null,
      resetEmailVerification: true,
    });
  });

  it("báo 409 khi email đã thuộc tài khoản khác", async () => {
    m.userRepo.findUserByEmail.mockResolvedValue(user({ id: "user-2" }));

    await expect(
      updateAdminCustomer(ADMIN_ID, USER_ID, {
        fullName: "Nguyễn Văn A",
        email: "moi@example.com",
        phone: "",
      }),
    ).rejects.toMatchObject({ status: 409, fields: [expect.objectContaining({ field: "email" })] });
    expect(m.userRepo.updateCustomerAccount).not.toHaveBeenCalled();
  });

  it("báo 409 khi SĐT đã thuộc tài khoản khác", async () => {
    m.userRepo.findUserByPhone.mockResolvedValue(user({ id: "user-2" }));

    await expect(
      updateAdminCustomer(ADMIN_ID, USER_ID, {
        fullName: "Nguyễn Văn A",
        email: "a@example.com",
        phone: "0909999888",
      }),
    ).rejects.toMatchObject({ status: 409, fields: [expect.objectContaining({ field: "phone" })] });
    expect(m.userRepo.updateCustomerAccount).not.toHaveBeenCalled();
  });
});

describe("deleteAdminCustomer", () => {
  it("chặn xóa tài khoản không phải khách hàng (403)", async () => {
    m.userRepo.findUserById.mockResolvedValue(user({ role: "ADMIN" }));

    await expect(deleteAdminCustomer(ADMIN_ID, USER_ID)).rejects.toMatchObject({ status: 403 });
    expect(m.userRepo.deleteCustomerAccount).not.toHaveBeenCalled();
  });

  it("báo 409 khi khách đã có đơn hàng (giữ lịch sử giao dịch)", async () => {
    m.orderRepo.countOrdersForUser.mockResolvedValue(2);

    await expect(deleteAdminCustomer(ADMIN_ID, USER_ID)).rejects.toMatchObject({ status: 409 });
    expect(m.userRepo.deleteCustomerAccount).not.toHaveBeenCalled();
  });

  it("xóa khách chưa có đơn hàng và ghi nhật ký", async () => {
    const result = await deleteAdminCustomer(ADMIN_ID, USER_ID);

    expect(result).toEqual({ id: USER_ID });
    expect(m.userRepo.deleteCustomerAccount).toHaveBeenCalledWith(USER_ID);
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "DELETE_CUSTOMER", entityId: USER_ID }),
    );
  });
});
