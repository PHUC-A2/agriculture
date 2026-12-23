import { z } from "zod";

/**
 * Schema validate cho cấu hình hệ thống (T10 — UC25, UC26).
 * Cập nhật website_settings (9 khóa) và payment_settings (thông tin ngân hàng/QR).
 */

function emptyToUndefined(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

function toBoolean(value: unknown): unknown {
  if (value === undefined || value === null || value === "") return undefined;
  if (value === true || value === "true" || value === "1" || value === 1) return true;
  if (value === false || value === "false" || value === "0" || value === 0) return false;
  return value;
}

const optionalText = (max: number, message: string) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, message).optional());

/** Ảnh cấu hình có thể là URL tuyệt đối hoặc đường dẫn vật lý `/uploads/...`. */
const IMAGE_REF_PATTERN = /^(?:https?:\/\/\S+|\/uploads\/\S+)$/;

const optionalImageRef = (message: string) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().max(500, "Đường dẫn ảnh không được vượt quá 500 ký tự.").regex(IMAGE_REF_PATTERN, message).optional(),
  );

const optionalPhone = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .max(20, "Số điện thoại không được vượt quá 20 ký tự.")
    .regex(/^(?:0|\+84)\d{9,10}$/, "Số điện thoại không đúng định dạng.")
    .optional(),
);

const optionalEmail = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .max(191, "Email không được vượt quá 191 ký tự.")
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email không đúng định dạng.")
    .optional(),
);

/** PATCH /api/admin/settings/website — 9 khóa cấu hình website. */
export const websiteSettingsUpdateSchema = z.object({
  siteName: z
    .string({ error: "Vui lòng nhập tên website." })
    .trim()
    .min(1, "Vui lòng nhập tên website.")
    .max(150, "Tên website không được vượt quá 150 ký tự."),
  siteLogo: optionalImageRef("Đường dẫn logo không hợp lệ."),
  siteDescription: optionalText(500, "Mô tả website không được vượt quá 500 ký tự."),
  homeBanner: optionalImageRef("Đường dẫn ảnh banner không hợp lệ."),
  aboutContent: optionalText(20000, "Nội dung giới thiệu không được vượt quá 20.000 ký tự."),
  contactPhone: optionalPhone,
  contactEmail: optionalEmail,
  contactAddress: optionalText(255, "Địa chỉ liên hệ không được vượt quá 255 ký tự."),
  footerContent: optionalText(2000, "Nội dung chân trang không được vượt quá 2000 ký tự."),
});

export type WebsiteSettingsUpdateInput = z.infer<typeof websiteSettingsUpdateSchema>;

/** PATCH /api/admin/settings/payment — thông tin ngân hàng nhận tiền + bật/tắt QR. */
export const paymentSettingsUpdateSchema = z.object({
  bankCode: z
    .string({ error: "Vui lòng nhập mã ngân hàng." })
    .trim()
    .min(1, "Vui lòng nhập mã ngân hàng.")
    .max(50, "Mã ngân hàng không được vượt quá 50 ký tự."),
  bankName: z
    .string({ error: "Vui lòng nhập tên ngân hàng." })
    .trim()
    .min(1, "Vui lòng nhập tên ngân hàng.")
    .max(150, "Tên ngân hàng không được vượt quá 150 ký tự."),
  accountNumber: z
    .string({ error: "Vui lòng nhập số tài khoản." })
    .trim()
    .min(1, "Vui lòng nhập số tài khoản.")
    .max(50, "Số tài khoản không được vượt quá 50 ký tự."),
  accountName: z
    .string({ error: "Vui lòng nhập tên chủ tài khoản." })
    .trim()
    .min(1, "Vui lòng nhập tên chủ tài khoản.")
    .max(150, "Tên chủ tài khoản không được vượt quá 150 ký tự."),
  transferPrefix: z
    .string({ error: "Vui lòng nhập tiền tố nội dung chuyển khoản." })
    .trim()
    .min(1, "Vui lòng nhập tiền tố nội dung chuyển khoản.")
    .max(50, "Tiền tố nội dung chuyển khoản không được vượt quá 50 ký tự."),
  qrEnabled: z.preprocess(toBoolean, z.boolean({ error: "Trạng thái QR không hợp lệ." })),
});

export type PaymentSettingsUpdateInput = z.infer<typeof paymentSettingsUpdateSchema>;
