import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Admin Setting Service (T10.2, T10.3 — UC25, UC26) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  imageStorage: { saveImage: vi.fn(), deleteStoredImage: vi.fn() },
  paymentSettingRepo: { findCurrentPaymentSetting: vi.fn(), saveCurrentPaymentSetting: vi.fn() },
  systemLogRepo: { createSystemLog: vi.fn() },
  websiteSettingRepo: { listWebsiteSettings: vi.fn(), upsertWebsiteSetting: vi.fn() },
}));

vi.mock("@/lib/image-storage", () => m.imageStorage);
vi.mock("@/repositories/payment-setting.repository", () => m.paymentSettingRepo);
vi.mock("@/repositories/system-log.repository", () => m.systemLogRepo);
vi.mock("@/repositories/website-setting.repository", () => m.websiteSettingRepo);

import {
  getAdminPaymentSettings,
  getAdminWebsiteSettings,
  updateAdminPaymentSettings,
  updateAdminWebsiteSettings,
} from "@/services/admin-setting.service";
import type { PaymentSettingsUpdateInput } from "@/validators/admin-setting.schema";

const ADMIN_ID = "admin-1";

const WEBSITE_INPUT = {
  siteName: "Nông sản địa phương",
  siteLogo: undefined,
  siteDescription: "Nông sản sạch",
  homeBanner: undefined,
  aboutContent: undefined,
  contactPhone: undefined,
  contactEmail: undefined,
  contactAddress: undefined,
  footerContent: undefined,
};

const PAYMENT_INPUT: PaymentSettingsUpdateInput = {
  bankCode: "VCB",
  bankName: "Vietcombank",
  accountNumber: "123456789",
  accountName: "NGUYEN VAN A",
  transferPrefix: "THANHTOAN",
  qrEnabled: true,
};

function settingRow(settingKey: string, settingValue: string | null) {
  return {
    id: `ws-${settingKey}`,
    settingKey,
    settingValue,
    updatedBy: ADMIN_ID,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-01T00:00:00Z"),
  };
}

function paymentSetting(overrides: Record<string, unknown> = {}) {
  return {
    id: "ps-1",
    bankCode: "VCB",
    bankName: "Vietcombank",
    accountNumber: "123456789",
    accountName: "NGUYEN VAN A",
    transferPrefix: "THANHTOAN",
    qrEnabled: true,
    updatedBy: ADMIN_ID,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-20T00:00:00Z"),
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.websiteSettingRepo.listWebsiteSettings.mockResolvedValue([settingRow("site_name", "Nông sản địa phương")]);
  m.websiteSettingRepo.upsertWebsiteSetting.mockResolvedValue(settingRow("site_name", "Nông sản địa phương"));
  m.imageStorage.saveImage.mockResolvedValue("/uploads/settings/new-logo.png");
  m.paymentSettingRepo.findCurrentPaymentSetting.mockResolvedValue(paymentSetting());
  m.paymentSettingRepo.saveCurrentPaymentSetting.mockResolvedValue(paymentSetting());
});

describe("getAdminWebsiteSettings", () => {
  it("trả giá trị mặc định cho các khóa còn thiếu", async () => {
    m.websiteSettingRepo.listWebsiteSettings.mockResolvedValue([]);

    const result = await getAdminWebsiteSettings();

    expect(result.siteName).toBe("Nông sản địa phương");
    expect(result.siteLogo).toBeNull();
    expect(result.contactEmail).toBeNull();
  });

  it("đọc đúng giá trị đã cấu hình", async () => {
    m.websiteSettingRepo.listWebsiteSettings.mockResolvedValue([
      settingRow("site_name", "Nông sản Việt"),
      settingRow("site_logo", "/uploads/settings/logo.png"),
    ]);

    const result = await getAdminWebsiteSettings();

    expect(result.siteName).toBe("Nông sản Việt");
    expect(result.siteLogo).toBe("/uploads/settings/logo.png");
  });
});

describe("updateAdminWebsiteSettings", () => {
  it("ghi đủ 9 khóa cấu hình và ghi nhật ký", async () => {
    await updateAdminWebsiteSettings(ADMIN_ID, WEBSITE_INPUT, {});

    expect(m.websiteSettingRepo.upsertWebsiteSetting).toHaveBeenCalledTimes(9);
    expect(m.websiteSettingRepo.upsertWebsiteSetting).toHaveBeenCalledWith(
      "site_name",
      "Nông sản địa phương",
      ADMIN_ID,
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE_WEBSITE_SETTINGS" }),
    );
  });

  it("lưu logo mới vật lý, cập nhật URL và xóa tệp logo cũ trên SSD", async () => {
    m.websiteSettingRepo.listWebsiteSettings.mockResolvedValue([
      settingRow("site_name", "Nông sản địa phương"),
      settingRow("site_logo", "/uploads/settings/old-logo.png"),
    ]);

    await updateAdminWebsiteSettings(
      ADMIN_ID,
      WEBSITE_INPUT,
      { logo: { buffer: Buffer.from("x"), mimeType: "image/png" } },
    );

    expect(m.imageStorage.saveImage).toHaveBeenCalledWith(
      { buffer: expect.any(Buffer), mimeType: "image/png" },
      "settings",
    );
    expect(m.websiteSettingRepo.upsertWebsiteSetting).toHaveBeenCalledWith(
      "site_logo",
      "/uploads/settings/new-logo.png",
      ADMIN_ID,
    );
    expect(m.imageStorage.deleteStoredImage).toHaveBeenCalledWith("/uploads/settings/old-logo.png");
  });

  it("không xóa tệp khi logo không đổi", async () => {
    await updateAdminWebsiteSettings(ADMIN_ID, WEBSITE_INPUT, {});

    expect(m.imageStorage.deleteStoredImage).not.toHaveBeenCalled();
  });
});

describe("getAdminPaymentSettings", () => {
  it("trả giá trị mặc định khi chưa cấu hình", async () => {
    m.paymentSettingRepo.findCurrentPaymentSetting.mockResolvedValue(null);

    const result = await getAdminPaymentSettings();

    expect(result).toMatchObject({
      bankCode: "",
      transferPrefix: "THANHTOAN",
      qrEnabled: false,
      updatedAt: "",
    });
  });

  it("trả cấu hình hiện hành kèm thời điểm cập nhật", async () => {
    const result = await getAdminPaymentSettings();

    expect(result).toMatchObject({ bankCode: "VCB", bankName: "Vietcombank", qrEnabled: true });
    expect(result.updatedAt).toBe("2026-12-20T00:00:00.000Z");
  });
});

describe("updateAdminPaymentSettings", () => {
  it("báo lỗi 500 khi không lưu được cấu hình", async () => {
    m.paymentSettingRepo.saveCurrentPaymentSetting.mockResolvedValue(null);

    await expect(updateAdminPaymentSettings(ADMIN_ID, PAYMENT_INPUT)).rejects.toMatchObject({
      status: 500,
    });
    expect(m.systemLogRepo.createSystemLog).not.toHaveBeenCalled();
  });

  it("lưu cấu hình, ghi nhật ký và trả DTO đã cập nhật", async () => {
    const result = await updateAdminPaymentSettings(ADMIN_ID, PAYMENT_INPUT);

    expect(m.paymentSettingRepo.saveCurrentPaymentSetting).toHaveBeenCalledWith(
      expect.objectContaining({ bankCode: "VCB", qrEnabled: true, updatedBy: ADMIN_ID }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE_PAYMENT_SETTINGS" }),
    );
    expect(result).toMatchObject({ bankCode: "VCB", qrEnabled: true });
  });
});
