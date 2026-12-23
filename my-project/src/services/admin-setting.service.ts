import { io } from "next/cache";
import { TRANSFER_CONTENT_PREFIX } from "@/lib/qr-payment";
import { deleteStoredImage, saveImage } from "@/lib/image-storage";
import { ServiceError } from "@/lib/service-error";
import type { AdminPaymentSettingsDto, AdminWebsiteSettingsDto } from "@/models/admin.model";
import { findCurrentPaymentSetting, saveCurrentPaymentSetting } from "@/repositories/payment-setting.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import { listWebsiteSettings, upsertWebsiteSetting } from "@/repositories/website-setting.repository";
import type {
  PaymentSettingsUpdateInput,
  WebsiteSettingsUpdateInput,
} from "@/validators/admin-setting.schema";

/**
 * Service nghiệp vụ cấu hình hệ thống (T10.2, T10.3 — UC25, UC26).
 *
 * - website_settings: 9 khóa nội dung website (logo/banner lưu vật lý, DB chỉ lưu URL).
 * - payment_settings: chỉ một cấu hình hiện hành; validate bắt buộc; QR lấy từ DB (không hardcode).
 * - Mọi thay đổi ghi `system_logs`; KHÔNG lộ thông tin ngân hàng ra Frontend công khai.
 */

/** Thư mục lưu logo/banner website trong `public/uploads`. */
const SETTINGS_IMAGE_FOLDER = "settings";

const DEFAULT_SITE_NAME = "Nông sản địa phương";

const WEBSITE_KEYS = {
  siteName: "site_name",
  siteLogo: "site_logo",
  siteDescription: "site_description",
  homeBanner: "home_banner",
  aboutContent: "about_content",
  contactPhone: "contact_phone",
  contactEmail: "contact_email",
  contactAddress: "contact_address",
  footerContent: "footer_content",
} as const;

/** Tệp ảnh logo/banner đã đọc thành Buffer ở tầng Controller. */
export type SettingsImageInput = {
  buffer: Buffer;
  mimeType: string;
};

export type AdminWebsiteSettingsFiles = {
  logo?: SettingsImageInput;
  banner?: SettingsImageInput;
};

function readSetting(map: Map<string, string | null>, key: string): string | null {
  const value = map.get(key);
  return value === undefined || value === null || value.trim() === "" ? null : value;
}

/** T10.2 — Đọc 9 khóa cấu hình website (kèm giá trị mặc định khi thiếu key). */
export async function getAdminWebsiteSettings(): Promise<AdminWebsiteSettingsDto> {
  await io();
  const rows = await listWebsiteSettings();
  const map = new Map(rows.map((row) => [row.settingKey, row.settingValue]));

  return {
    siteName: readSetting(map, WEBSITE_KEYS.siteName) ?? DEFAULT_SITE_NAME,
    siteLogo: readSetting(map, WEBSITE_KEYS.siteLogo),
    siteDescription: readSetting(map, WEBSITE_KEYS.siteDescription),
    homeBanner: readSetting(map, WEBSITE_KEYS.homeBanner),
    aboutContent: readSetting(map, WEBSITE_KEYS.aboutContent),
    contactPhone: readSetting(map, WEBSITE_KEYS.contactPhone),
    contactEmail: readSetting(map, WEBSITE_KEYS.contactEmail),
    contactAddress: readSetting(map, WEBSITE_KEYS.contactAddress),
    footerContent: readSetting(map, WEBSITE_KEYS.footerContent),
  };
}

/**
 * T10.2 — Ghi 9 khóa cấu hình website; logo/banner mới được lưu vật lý và xóa tệp cũ trên SSD.
 */
export async function updateAdminWebsiteSettings(
  adminId: string,
  input: WebsiteSettingsUpdateInput,
  files: AdminWebsiteSettingsFiles = {},
): Promise<AdminWebsiteSettingsDto> {
  await io();

  const before = await getAdminWebsiteSettings();

  let siteLogo = input.siteLogo ?? null;
  if (files.logo) {
    siteLogo = await saveImage(files.logo, SETTINGS_IMAGE_FOLDER);
  }

  let homeBanner = input.homeBanner ?? null;
  if (files.banner) {
    homeBanner = await saveImage(files.banner, SETTINGS_IMAGE_FOLDER);
  }

  const values: Record<string, string | null> = {
    [WEBSITE_KEYS.siteName]: input.siteName,
    [WEBSITE_KEYS.siteLogo]: siteLogo,
    [WEBSITE_KEYS.siteDescription]: input.siteDescription ?? null,
    [WEBSITE_KEYS.homeBanner]: homeBanner,
    [WEBSITE_KEYS.aboutContent]: input.aboutContent ?? null,
    [WEBSITE_KEYS.contactPhone]: input.contactPhone ?? null,
    [WEBSITE_KEYS.contactEmail]: input.contactEmail ?? null,
    [WEBSITE_KEYS.contactAddress]: input.contactAddress ?? null,
    [WEBSITE_KEYS.footerContent]: input.footerContent ?? null,
  };

  for (const [settingKey, settingValue] of Object.entries(values)) {
    await upsertWebsiteSetting(settingKey, settingValue, adminId);
  }

  // Ảnh cũ bị thay thế ⇒ xóa tệp vật lý để tránh rác trên SSD.
  if (before.siteLogo && before.siteLogo !== siteLogo) {
    await deleteStoredImage(before.siteLogo);
  }
  if (before.homeBanner && before.homeBanner !== homeBanner) {
    await deleteStoredImage(before.homeBanner);
  }

  await createSystemLog({
    userId: adminId,
    action: "UPDATE_WEBSITE_SETTINGS",
    entityType: "website_settings",
    entityId: null,
    description: "Cập nhật cấu hình website (tên, logo, banner, giới thiệu, liên hệ, chân trang).",
  });

  return getAdminWebsiteSettings();
}

/** T10.3 — Đọc cấu hình thanh toán hiện hành (trả giá trị mặc định khi chưa cấu hình). */
export async function getAdminPaymentSettings(): Promise<AdminPaymentSettingsDto> {
  await io();
  const setting = await findCurrentPaymentSetting();
  if (!setting) {
    return {
      bankCode: "",
      bankName: "",
      accountNumber: "",
      accountName: "",
      transferPrefix: TRANSFER_CONTENT_PREFIX,
      qrEnabled: false,
      updatedAt: "",
    };
  }

  return {
    bankCode: setting.bankCode,
    bankName: setting.bankName,
    accountNumber: setting.accountNumber,
    accountName: setting.accountName,
    transferPrefix: setting.transferPrefix,
    qrEnabled: setting.qrEnabled,
    updatedAt: setting.updatedAt.toISOString(),
  };
}

/** T10.3 — Lưu cấu hình ngân hàng/QR, đảm bảo chỉ một cấu hình hiện hành. */
export async function updateAdminPaymentSettings(
  adminId: string,
  input: PaymentSettingsUpdateInput,
): Promise<AdminPaymentSettingsDto> {
  await io();

  const saved = await saveCurrentPaymentSetting({
    bankCode: input.bankCode,
    bankName: input.bankName,
    accountNumber: input.accountNumber,
    accountName: input.accountName,
    transferPrefix: input.transferPrefix,
    qrEnabled: input.qrEnabled,
    updatedBy: adminId,
  });

  if (!saved) {
    throw new ServiceError("Không thể lưu cấu hình thanh toán. Vui lòng thử lại.", 500);
  }

  await createSystemLog({
    userId: adminId,
    action: "UPDATE_PAYMENT_SETTINGS",
    entityType: "payment_settings",
    entityId: saved.id,
    description: `Cập nhật cấu hình thanh toán (${input.bankName}); QR ${input.qrEnabled ? "bật" : "tắt"}.`,
  });

  return {
    bankCode: saved.bankCode,
    bankName: saved.bankName,
    accountNumber: saved.accountNumber,
    accountName: saved.accountName,
    transferPrefix: saved.transferPrefix,
    qrEnabled: saved.qrEnabled,
    updatedAt: saved.updatedAt.toISOString(),
  };
}
