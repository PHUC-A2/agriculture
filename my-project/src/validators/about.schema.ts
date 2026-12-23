import { z } from "zod";
import { paginationQuerySchema } from "@/validators/catalog.schema";

/**
 * Schema validate cho các bài viết trang Giới thiệu (T11 — UC27).
 * `slug` được sinh an toàn từ tiêu đề nếu bỏ trống; tiêu đề & slug không được trùng (kiểm tra ở Service).
 */

function emptyToUndefined(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

/** Ảnh đại diện có thể là URL tuyệt đối hoặc đường dẫn nội bộ (`/uploads/...`, `/images/...`). */
const IMAGE_REF_PATTERN = /^(?:https?:\/\/\S+|\/\S+)$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

const optionalText = (max: number, message: string) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, message).optional());

export const ABOUT_STATUS_VALUES = ["DRAFT", "PUBLISHED"] as const;

export const aboutStatusSchema = z.enum(ABOUT_STATUS_VALUES, {
  error: "Trạng thái bài viết không hợp lệ.",
});

/** POST/PUT /api/admin/about — tạo/cập nhật một bài viết Giới thiệu. */
export const aboutInputSchema = z.object({
  title: z
    .string({ error: "Vui lòng nhập tiêu đề bài viết." })
    .trim()
    .min(1, "Vui lòng nhập tiêu đề bài viết.")
    .max(255, "Tiêu đề không được vượt quá 255 ký tự."),
  slug: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(220, "Đường dẫn (slug) không được vượt quá 220 ký tự.")
      .regex(SLUG_PATTERN, "Đường dẫn (slug) chỉ gồm chữ thường, số và dấu gạch ngang.")
      .optional(),
  ),
  thumbnail: optionalImageRef("Đường dẫn ảnh đại diện không hợp lệ."),
  content: z.preprocess(
    emptyToUndefined,
    z.string().max(200000, "Nội dung bài viết quá dài.").optional(),
  ),
  metaTitle: optionalText(255, "SEO Title không được vượt quá 255 ký tự."),
  metaDescription: optionalText(500, "SEO Description không được vượt quá 500 ký tự."),
  status: z.preprocess(emptyToUndefined, aboutStatusSchema.optional()),
});

export type AboutInput = z.infer<typeof aboutInputSchema>;

/** GET /api/admin/about — tìm kiếm + phân trang danh sách bài viết. */
export const aboutListQuerySchema = paginationQuerySchema.extend({
  keyword: optionalText(255, "Từ khóa tìm kiếm tối đa 255 ký tự."),
});

export type AboutListQueryInput = z.infer<typeof aboutListQuerySchema>;

export const aboutIdParamSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã bài viết.").max(36, "Mã bài viết không hợp lệ."),
});

export const aboutSlugParamSchema = z.object({
  slug: z.string().trim().min(1, "Thiếu đường dẫn bài viết.").max(220, "Đường dẫn bài viết không hợp lệ."),
});
