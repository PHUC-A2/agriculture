import { API_ROUTES } from "@/constants/routes";
import { apiRequest } from "@/lib/api-client";
import type { ProductSummaryDto } from "@/models/catalog.model";
import type { Paginated } from "@/types";

/** Số gợi ý sản phẩm tối đa hiển thị dưới ô tìm kiếm ở Header. */
export const PRODUCT_SUGGESTION_LIMIT = 5;

/**
 * Lấy danh sách gợi ý sản phẩm theo từ khóa cho ô tìm kiếm công khai.
 * Trả mảng rỗng khi từ khóa trống; dùng chung API tìm kiếm công khai `/api/public/products`.
 */
export async function fetchProductSuggestions(keyword: string): Promise<ProductSummaryDto[]> {
  const trimmed = keyword.trim();
  if (trimmed.length === 0) return [];

  const params = new URLSearchParams({
    keyword: trimmed,
    pageSize: String(PRODUCT_SUGGESTION_LIMIT),
  });
  const result = await apiRequest<Paginated<ProductSummaryDto>>(
    `${API_ROUTES.public.products}?${params.toString()}`,
  );
  return result.items;
}
