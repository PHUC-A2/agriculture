import { z } from "zod";
import { paginationQuerySchema, PRODUCT_SORT_VALUES } from "@/validators/catalog.schema";

/**
 * Schema validate cho quản lý sản phẩm (T08.3 — UC20).
 * Giá > 0, tồn kho không âm; slug sinh an toàn nếu bỏ trống và không được trùng.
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

function toNumber(value: unknown): unknown {
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return value;
}

const IMAGE_URL_PATTERN = /^https?:\/\/\S+$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const PRODUCT_STATUS_VALUES = ["ACTIVE", "INACTIVE"] as const;

const optionalText = (max: number, message: string) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, message).optional());

/** Dữ liệu tạo/cập nhật sản phẩm (dùng chung cho POST và PATCH). */
export const productInputSchema = z.object({
  name: z
    .string({ error: "Vui lòng nhập tên sản phẩm." })
    .trim()
    .min(1, "Vui lòng nhập tên sản phẩm.")
    .max(200, "Tên sản phẩm không được vượt quá 200 ký tự."),
  slug: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(220, "Đường dẫn (slug) không được vượt quá 220 ký tự.")
      .regex(SLUG_PATTERN, "Đường dẫn (slug) chỉ gồm chữ thường, số và dấu gạch ngang.")
      .optional(),
  ),
  categoryId: z
    .string({ error: "Vui lòng chọn danh mục." })
    .trim()
    .min(1, "Vui lòng chọn danh mục.")
    .max(36, "Mã danh mục không hợp lệ."),
  shortDescription: optionalText(500, "Mô tả ngắn không được vượt quá 500 ký tự."),
  description: optionalText(20000, "Mô tả chi tiết không được vượt quá 20.000 ký tự."),
  price: z.preprocess(
    toNumber,
    z
      .number({ error: "Giá sản phẩm không hợp lệ." })
      .int("Giá sản phẩm phải là số nguyên.")
      .gt(0, "Giá sản phẩm phải lớn hơn 0."),
  ),
  unit: z
    .string({ error: "Vui lòng nhập đơn vị tính." })
    .trim()
    .min(1, "Vui lòng nhập đơn vị tính.")
    .max(50, "Đơn vị tính không được vượt quá 50 ký tự."),
  stockQuantity: z.preprocess(
    toNumber,
    z
      .number({ error: "Số lượng tồn kho không hợp lệ." })
      .int("Số lượng tồn kho phải là số nguyên.")
      .min(0, "Số lượng tồn kho không được âm.")
      .default(0),
  ),
  origin: optionalText(255, "Xuất xứ không được vượt quá 255 ký tự."),
  specifications: optionalText(5000, "Thông số kỹ thuật không được vượt quá 5000 ký tự."),
  thumbnailUrl: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(500, "Đường dẫn ảnh đại diện không được vượt quá 500 ký tự.")
      .regex(IMAGE_URL_PATTERN, "Đường dẫn ảnh đại diện không hợp lệ.")
      .optional(),
  ),
  isFeatured: z.preprocess(toBoolean, z.boolean().optional()),
  status: z.preprocess(emptyToUndefined, z.enum(PRODUCT_STATUS_VALUES).optional()),
});

export type ProductInput = z.infer<typeof productInputSchema>;

/** GET /api/admin/products — tìm kiếm/lọc theo danh mục, trạng thái + phân trang. */
export const productListQuerySchema = paginationQuerySchema.extend({
  keyword: optionalText(200, "Từ khóa tìm kiếm tối đa 200 ký tự."),
  categoryId: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(36, "Mã danh mục không hợp lệ.").optional(),
  ),
  status: z.preprocess(emptyToUndefined, z.enum(PRODUCT_STATUS_VALUES).optional()),
  sort: z.preprocess(emptyToUndefined, z.enum(PRODUCT_SORT_VALUES).optional()),
});

export type ProductListQueryInput = z.infer<typeof productListQuerySchema>;

export const productIdParamSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã sản phẩm.").max(36, "Mã sản phẩm không hợp lệ."),
});

/** Sắp xếp lại ảnh sản phẩm theo thứ tự id mong muốn. */
export const productImageReorderSchema = z.object({
  imageIds: z.array(z.string().trim().min(1).max(36)).min(1, "Danh sách ảnh không hợp lệ."),
});

export type ProductImageReorderInput = z.infer<typeof productImageReorderSchema>;
