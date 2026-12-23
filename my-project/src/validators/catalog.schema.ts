import { z } from "zod";

/**
 * Schema validate cho nhóm chức năng Public (T04 — UC07–UC10) và tiện ích phân trang.
 * Dữ liệu đầu vào của các API công khai luôn được chuẩn hóa tại đây (không tin tưởng Frontend).
 */

/** Giá trị rỗng trên query string được coi là "không truyền". */
function emptyToUndefined(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

const optionalText = (max: number, message: string) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, message).optional());

const optionalNonNegativeInt = (message: string) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number({ error: message }).int(message).min(0, "Giá trị không được âm.").optional(),
  );

export const PRODUCT_SORT_VALUES = ["newest", "price_asc", "price_desc"] as const;
export const productSortSchema = z.enum(PRODUCT_SORT_VALUES, {
  error: "Kiểu sắp xếp không hợp lệ.",
});
export type ProductSort = (typeof PRODUCT_SORT_VALUES)[number];

/** Phân trang dùng chung (mặc định 12 phần tử/trang, tối đa 60). */
export const paginationQuerySchema = z.object({
  page: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int("Số trang phải là số nguyên.")
      .min(1, "Số trang tối thiểu là 1.")
      .max(10_000, "Số trang quá lớn.")
      .default(1),
  ),
  pageSize: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int("Số phần tử mỗi trang phải là số nguyên.")
      .min(1, "Số phần tử mỗi trang tối thiểu là 1.")
      .max(60, "Số phần tử mỗi trang tối đa là 60.")
      .default(12),
  ),
});

/** T04.2 — Bộ lọc/tìm kiếm/sắp xếp danh sách sản phẩm công khai. */
export const productListQuerySchema = paginationQuerySchema.extend({
  keyword: optionalText(100, "Từ khóa tìm kiếm tối đa 100 ký tự."),
  category: optionalText(180, "Mã danh mục không hợp lệ."),
  minPrice: optionalNonNegativeInt("Giá tối thiểu phải là số nguyên."),
  maxPrice: optionalNonNegativeInt("Giá tối đa phải là số nguyên."),
  inStock: z.preprocess(
    emptyToUndefined,
    z
      .enum(["true", "false", "1", "0"])
      .transform((value) => value === "true" || value === "1")
      .optional(),
  ),
  sort: z.preprocess(emptyToUndefined, productSortSchema.optional()),
});

export type ProductListQueryInput = z.infer<typeof productListQuerySchema>;

/** Chuẩn hóa và kiểm tra khoảng giá (min ≤ max). */
export function normalizePriceRange(input: ProductListQueryInput): {
  minPrice?: number;
  maxPrice?: number;
} {
  let { minPrice, maxPrice } = input;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }
  return { minPrice, maxPrice };
}

/** T04.3 — Tra cứu theo slug (danh mục/sản phẩm). */
export const slugParamSchema = z.object({
  slug: z.string().trim().min(1, "Thiếu mã tra cứu.").max(220, "Mã tra cứu quá dài."),
});
