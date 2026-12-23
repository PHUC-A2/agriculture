"use client";

import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { Pagination } from "@/components/ui";

export interface OrderPaginationProps {
  page: number;
  totalPages: number;
  /** Trạng thái đang lọc để giữ nguyên khi chuyển trang. */
  status?: string;
  className?: string;
}

/** Phân trang danh sách đơn hàng (T06.3) — đẩy `page` lên URL để Server Component truy vấn lại. */
export function OrderPagination({ page, totalPages, status, className }: OrderPaginationProps) {
  const router = useRouter();

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (nextPage > 1) params.set("page", String(nextPage));
    const queryString = params.toString();
    router.push(queryString ? `${ROUTES.user.orders}?${queryString}` : ROUTES.user.orders);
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
