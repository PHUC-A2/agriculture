import { z } from "zod";
import { paginationQuerySchema } from "@/validators/catalog.schema";

/**
 * Schema validate cho quản lý danh mục (T08.2 — UC19).
 * `slug` được sinh an toàn nếu bỏ trống; tên & slug không được trùng (kiểm tra ở Service).
 */

function emptyToUndefined(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

/** Chuẩn hóa cờ boolean khi nhận từ JSON (true/false) hoặc form-data ("true"/"false"/"1"/"0"). */
function toBoolean(value: unknown): unknown {
  if (value === undefined || value === null || value === "") return undefined;
  if (value === true || value === "true" || value === "1" || value === 1) return true;
  if (value === false || value === "false" || value === "0" || value === 0) return false;
  return value;
}

const IMAGE_URL_PATTERN = /^https?:\/\/\S+$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const optionalText = (max: number, message: string) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, message).optional());

const optionalImageUrl = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .max(500, "Đường dẫn ảnh không được vượt quá 500 ký tự.")
    .regex(IMAGE_URL_PATTERN, "Đường dẫn ảnh không hợp lệ.")
    .optional(),
);

/** Dữ liệu tạo/cập nhật danh mục (dùng chung cho POST và PATCH). */
export const categoryInputSchema = z.object({
  name: z
    .string({ error: "Vui lòng nhập tên danh mục." })
    .trim()
    .min(1, "Vui lòng nhập tên danh mục.")
    .max(150, "Tên danh mục không được vượt quá 150 ký tự."),
  slug: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(180, "Đường dẫn (slug) không được vượt quá 180 ký tự.")
      .regex(SLUG_PATTERN, "Đường dẫn (slug) chỉ gồm chữ thường, số và dấu gạch ngang.")
      .optional(),
  ),
  description: optionalText(2000, "Mô tả danh mục không được vượt quá 2000 ký tự."),
  imageUrl: optionalImageUrl,
  isActive: z.preprocess(toBoolean, z.boolean().optional()),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

/** GET /api/admin/categories — tìm kiếm + phân trang. */
export const categoryListQuerySchema = paginationQuerySchema.extend({
  keyword: optionalText(150, "Từ khóa tìm kiếm tối đa 150 ký tự."),
});

export type CategoryListQueryInput = z.infer<typeof categoryListQuerySchema>;

export const categoryIdParamSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã danh mục.").max(36, "Mã danh mục không hợp lệ."),
});
