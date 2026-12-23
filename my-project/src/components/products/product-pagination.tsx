"use client";

import { useRouter } from "next/navigation";
import { Pagination } from "@/components/ui";

export interface ProductPaginationProps {
  /** Trang hiện tại (bắt đầu từ 1). */
  page: number;
  totalPages: number;
  /** Đường dẫn gốc của danh sách, ví dụ `/products` hoặc `/categories/rau-cu`. */
  basePath: string;
  /** Tham số truy vấn hiện tại cần giữ lại khi chuyển trang. */
  query: Record<string, string>;
  className?: string;
}

/**
 * Phân trang danh sách sản phẩm (T04.2): đẩy `page` lên URL để Server Component truy vấn lại,
 * đồng thời giữ nguyên các bộ lọc/tìm kiếm hiện có.
 */
export function ProductPagination({
  page,
  totalPages,
  basePath,
  query,
  className,
}: ProductPaginationProps) {
  const router = useRouter();

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams(query);
    if (nextPage > 1) {
      params.set("page", String(nextPage));
    } else {
      params.delete("page");
    }
    const queryString = params.toString();
    router.push(queryString ? `${basePath}?${queryString}` : basePath);
  };

  return (
    <Pagination
      page={page}
      totalPages={totalPages}
      onPageChange={handlePageChange}
      className={className}
    />
  );
}
