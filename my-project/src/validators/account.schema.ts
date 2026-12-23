import { z } from "zod";

/**
 * Schema validate cho khu vực tài khoản USER (T07 — UC16, UC17).
 * `PATCH /api/account/profile` chỉ cho phép đổi họ tên, SĐT và ảnh đại diện;
 * Email và vai trò KHÔNG bao giờ được nhận từ request.
 */

/** Số điện thoại Việt Nam: bắt đầu bằng 0 hoặc +84, theo sau là 9–10 chữ số. */
const PHONE_PATTERN = /^(?:0|\+84)\d{9,10}$/;

/** Ảnh đại diện: định dạng và dung lượng tối đa cho phép tải lên Cloudinary. */
export const AVATAR_ALLOWED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
] as const;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

const IMAGE_URL_PATTERN = /^https?:\/\/\S+$/;

/**
 * T07.2 — Cập nhật hồ sơ cá nhân.
 * - `phone`: rỗng ⇒ xóa số điện thoại (null).
 * - `avatarUrl`: KHÔNG truyền ⇒ giữ nguyên ảnh hiện tại; chuỗi rỗng ⇒ xóa ảnh; URL ⇒ đặt ảnh mới.
 */
export const updateProfileSchema = z.object({
  fullName: z
    .string({ error: "Vui lòng nhập họ và tên." })
    .trim()
    .min(1, "Vui lòng nhập họ và tên.")
    .max(150, "Họ và tên không được vượt quá 150 ký tự."),
  phone: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .max(20, "Số điện thoại không được vượt quá 20 ký tự.")
        .regex(PHONE_PATTERN, "Số điện thoại không đúng định dạng."),
    ])
    .optional()
    .transform((value) => (value ? value : null)),
  avatarUrl: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .max(500, "Đường dẫn ảnh đại diện không được vượt quá 500 ký tự.")
        .regex(IMAGE_URL_PATTERN, "Đường dẫn ảnh đại diện không hợp lệ."),
    ])
    .optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
