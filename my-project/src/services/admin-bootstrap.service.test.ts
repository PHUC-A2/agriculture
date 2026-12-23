import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Không khởi tạo PrismaClient thật (tránh kết nối MySQL trong unit test). */
vi.mock("@/lib/prisma", () => ({
  prisma: {},
  default: {},
}));

import {
  AdminBootstrapError,
  BOOTSTRAP_LOCK_NAME,
  computeAdminFingerprint,
  readAdminEnvConfig,
  syncAdminFromEnv,
  type AdminEnvConfig,
} from "@/services/admin-bootstrap.service";
import { hashPassword } from "@/lib/password";
import { USER_ROLES } from "@/constants/roles";

type MockFn = ReturnType<typeof vi.fn>;

type MockTx = {
  $queryRaw: MockFn;
  user: {
    count: MockFn;
    create: MockFn;
    findUnique: MockFn;
    findFirst: MockFn;
    update: MockFn;
  };
  adminBootstrap: { findFirst: MockFn; create: MockFn; update: MockFn };
  userSession: { updateMany: MockFn };
  systemLog: { create: MockFn };
};

function createTx(): MockTx {
  return {
    $queryRaw: vi.fn().mockResolvedValue([{ acquired: 1 }]),
    user: {
      count: vi.fn().mockResolvedValue(0),
      create: vi.fn().mockResolvedValue({ id: "admin-1" }),
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockResolvedValue({}),
    },
    adminBootstrap: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
    },
    userSession: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    systemLog: { create: vi.fn().mockResolvedValue({}) },
  };
}

function createClient(tx: MockTx) {
  const client = {
    $transaction: vi.fn(async (fn: (t: MockTx) => Promise<unknown>) => fn(tx)),
  };
  return { client: client as unknown as Parameters<typeof syncAdminFromEnv>[1], spy: client };
}

const baseConfig: AdminEnvConfig = {
  name: "Quản trị viên",
  email: "admin@nongsan.vn",
  password: "Admin@12345",
  secret: "bootstrap-secret-0123456789",
};

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("BOOTSTRAP_LOCK_NAME", () => {
  it("là hằng số khóa MySQL dùng chung", () => {
    expect(BOOTSTRAP_LOCK_NAME).toBe("agriculture_admin_bootstrap_lock");
  });
});

describe("readAdminEnvConfig", () => {
  function setEnv(overrides: Record<string, string | undefined>) {
    const values: Record<string, string | undefined> = {
      ADMIN_NAME: "Quản trị viên",
      ADMIN_EMAIL: "admin@nongsan.vn",
      ADMIN_PASSWORD: "Admin@12345",
      ADMIN_BOOTSTRAP_SECRET: "bootstrap-secret-0123456789",
      ...overrides,
    };
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }

  it("đọc thành công và chuẩn hóa tên/email", () => {
    setEnv({ ADMIN_NAME: "  Nguyễn   Văn A ", ADMIN_EMAIL: " ADMIN@NongSan.VN " });
    const config = readAdminEnvConfig();
    expect(config.name).toBe("Nguyễn Văn A");
    expect(config.email).toBe("admin@nongsan.vn");
  });

  it("lỗi khi thiếu ADMIN_NAME", () => {
    setEnv({ ADMIN_NAME: undefined });
    expect(() => readAdminEnvConfig()).toThrowError(/ADMIN_NAME/);
  });

  it("lỗi khi email sai định dạng", () => {
    setEnv({ ADMIN_EMAIL: "khong-phai-email" });
    expect(() => readAdminEnvConfig()).toThrowError(AdminBootstrapError);
    expect(() => readAdminEnvConfig()).toThrowError(/không đúng định dạng email/);
  });

  it("lỗi khi mật khẩu ngắn hơn 8 ký tự", () => {
    setEnv({ ADMIN_PASSWORD: "1234567" });
    expect(() => readAdminEnvConfig()).toThrowError(/tối thiểu 8 ký tự/);
  });

  it("lỗi khi thiếu/ngắn ADMIN_BOOTSTRAP_SECRET", () => {
    setEnv({ ADMIN_BOOTSTRAP_SECRET: "short" });
    expect(() => readAdminEnvConfig()).toThrowError(/ADMIN_BOOTSTRAP_SECRET/);
  });
});

describe("computeAdminFingerprint", () => {
  it("trả về HMAC-SHA256 hex ổn định với cùng cấu hình", () => {
    const a = computeAdminFingerprint(baseConfig);
    const b = computeAdminFingerprint(baseConfig);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("chuẩn hóa tên và email trước khi băm", () => {
    const normalized = computeAdminFingerprint(baseConfig);
    const messy = computeAdminFingerprint({
      ...baseConfig,
      name: "  Quản   trị viên ",
      email: " ADMIN@NongSan.VN ",
    });
    expect(messy).toBe(normalized);
  });

  it("đổi mật khẩu tạo fingerprint khác", () => {
    expect(computeAdminFingerprint({ ...baseConfig, password: "Khac@12345" })).not.toBe(
      computeAdminFingerprint(baseConfig),
    );
  });

  it("đổi secret tạo fingerprint khác", () => {
    expect(computeAdminFingerprint({ ...baseConfig, secret: "secret-khac-0123456789" })).not.toBe(
      computeAdminFingerprint(baseConfig),
    );
  });
});

describe("syncAdminFromEnv", () => {
  it("tạo ADMIN mới khi Database chưa có (case thành công)", async () => {
    const tx = createTx();
    const { client } = createClient(tx);

    const result = await syncAdminFromEnv(baseConfig, client);

    expect(result.status).toBe("created");
    expect(result.adminUserId).toBe("admin-1");
    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ role: USER_ROLES.ADMIN, email: baseConfig.email }),
      }),
    );
    expect(tx.adminBootstrap.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ envFingerprint: computeAdminFingerprint(baseConfig) }),
      }),
    );
    // Khóa Database được lấy và giải phóng.
    expect(tx.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it("giữ nguyên khi ENV không đổi — KHÔNG ghi đè mật khẩu", async () => {
    const tx = createTx();
    const { client } = createClient(tx);
    tx.user.count.mockResolvedValue(1);
    tx.adminBootstrap.findFirst.mockResolvedValue({
      id: "b1",
      adminUserId: "admin-1",
      envFingerprint: computeAdminFingerprint(baseConfig),
      lastSyncedAt: new Date(),
    });
    tx.user.findUnique.mockResolvedValue({
      id: "admin-1",
      role: USER_ROLES.ADMIN,
      fullName: baseConfig.name,
      email: baseConfig.email,
      passwordHash: "hash-cu",
      emailVerifiedAt: new Date(),
    });

    const result = await syncAdminFromEnv(baseConfig, client);

    expect(result.status).toBe("unchanged");
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(tx.adminBootstrap.update).not.toHaveBeenCalled();
  });

  it("cập nhật và thu hồi phiên khi mật khẩu đổi (case thành công)", async () => {
    const tx = createTx();
    const { client } = createClient(tx);
    tx.user.count.mockResolvedValue(1);
    tx.adminBootstrap.findFirst.mockResolvedValue({
      id: "b1",
      adminUserId: "admin-1",
      envFingerprint: "fingerprint-cu",
      lastSyncedAt: new Date(),
    });
    tx.user.findUnique.mockResolvedValue({
      id: "admin-1",
      role: USER_ROLES.ADMIN,
      fullName: baseConfig.name,
      email: baseConfig.email,
      passwordHash: await hashPassword("OldPass@123"),
      emailVerifiedAt: new Date(),
    });

    const result = await syncAdminFromEnv(baseConfig, client);

    expect(result.status).toBe("updated");
    expect(result.changes).toContain("mật khẩu");
    expect(tx.user.update).toHaveBeenCalled();
    expect(tx.userSession.updateMany).toHaveBeenCalled();
    expect(tx.adminBootstrap.update).toHaveBeenCalled();
  });

  it("thu hồi phiên khi email đổi nhưng mật khẩu giữ nguyên", async () => {
    const tx = createTx();
    const { client } = createClient(tx);
    tx.user.count.mockResolvedValue(1);
    tx.adminBootstrap.findFirst.mockResolvedValue({
      id: "b1",
      adminUserId: "admin-1",
      envFingerprint: "fingerprint-cu",
      lastSyncedAt: new Date(),
    });
    tx.user.findUnique.mockResolvedValue({
      id: "admin-1",
      role: USER_ROLES.ADMIN,
      fullName: baseConfig.name,
      email: "old@nongsan.vn",
      passwordHash: await hashPassword(baseConfig.password),
      emailVerifiedAt: new Date(),
    });

    const result = await syncAdminFromEnv(baseConfig, client);

    expect(result.status).toBe("updated");
    expect(result.changes).toEqual(["email"]);
    expect(tx.userSession.updateMany).toHaveBeenCalled();
  });

  it("dừng khởi động khi có nhiều hơn 1 ADMIN (case lỗi)", async () => {
    const tx = createTx();
    const { client } = createClient(tx);
    tx.user.count.mockResolvedValue(2);

    await expect(syncAdminFromEnv(baseConfig, client)).rejects.toThrowError(AdminBootstrapError);
    await expect(syncAdminFromEnv(baseConfig, client)).rejects.toThrowError(/2 tài khoản ADMIN/);
  });

  it("dừng khi có ADMIN nhưng thiếu bản ghi admin_bootstrap", async () => {
    const tx = createTx();
    const { client } = createClient(tx);
    tx.user.count.mockResolvedValue(1);
    tx.adminBootstrap.findFirst.mockResolvedValue(null);

    await expect(syncAdminFromEnv(baseConfig, client)).rejects.toThrowError(/không có bản ghi/);
  });

  it("dừng khi bản ghi bootstrap trỏ tới tài khoản không hợp lệ", async () => {
    const tx = createTx();
    const { client } = createClient(tx);
    tx.user.count.mockResolvedValue(1);
    tx.adminBootstrap.findFirst.mockResolvedValue({
      id: "b1",
      adminUserId: "ghost",
      envFingerprint: "x",
      lastSyncedAt: new Date(),
    });
    tx.user.findUnique.mockResolvedValue(null);

    await expect(syncAdminFromEnv(baseConfig, client)).rejects.toThrowError(/không hợp lệ/);
  });

  it("dừng khi không lấy được khóa Database", async () => {
    const tx = createTx();
    const { client } = createClient(tx);
    tx.$queryRaw.mockResolvedValue([{ acquired: 0 }]);

    await expect(syncAdminFromEnv(baseConfig, client)).rejects.toThrowError(/Không lấy được khóa/);
  });
});
