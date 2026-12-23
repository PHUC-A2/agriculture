import { z } from "zod";

/**
 * Schema validate cho trang Giới thiệu (T11 — UC27).
 * `PUT /api/admin/about` cập nhật nội dung; trạng thái Nháp/Xuất bản do endpoint riêng điều khiển.
 */

function emptyToUndefined(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

/** Ảnh đại diện có thể là URL tuyệt đối hoặc đường dẫn nội bộ (`/uploads/...`, `/images/...`). */
const IMAGE_REF_PATTERN = /^(?:https?:\/\/\S+|\/\S+)$/;

const optionalImageRef = (message: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(500, "Đường dẫn ảnh không được vượt quá 500 ký tự.")
      .regex(IMAGE_REF_PATTERN, message)
      .optional(),
  );

/** PUT /api/admin/about — cập nhật tiêu đề, thumbnail, nội dung HTML và thông tin SEO (không đổi status). */
export const aboutUpdateSchema = z.object({
  title: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(255, "Tiêu đề không được vượt quá 255 ký tự.").optional(),
  ),
  thumbnail: optionalImageRef("Đường dẫn ảnh đại diện không hợp lệ."),
  content: z.preprocess(
    emptyToUndefined,
    z.string().max(200000, "Nội dung trang Giới thiệu quá dài.").optional(),
  ),
  metaTitle: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(255, "SEO Title không được vượt quá 255 ký tự.").optional(),
  ),
  metaDescription: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(500, "SEO Description không được vượt quá 500 ký tự.").optional(),
  ),
});

export type AboutUpdateInput = z.infer<typeof aboutUpdateSchema>;
