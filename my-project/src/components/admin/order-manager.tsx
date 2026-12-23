"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, RotateCcw } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/constants/statuses";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { AdminOrderListItemDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import {
  Button,
  Card,
  EmptyState,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  ...Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

const PAYMENT_METHOD_OPTIONS = [
  { value: "", label: "Tất cả phương thức" },
  ...Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label })),
];

/**
 * Quản lý đơn hàng (T09.1 — UC21): danh sách + tìm kiếm/lọc/phân trang.
 * Chi tiết và các thao tác xử lý đơn nằm ở trang riêng `/admin/orders/[id]`.
 */
export function OrderManager() {
  const router = useRouter();

  const [data, setData] = useState<Paginated<AdminOrderListItemDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (status) params.set("status", status);
      if (paymentMethod) params.set("paymentMethod", paymentMethod);
      const result = await apiRequest<Paginated<AdminOrderListItemDto>>(
        `${API_ROUTES.admin.orders}?${params.toString()}`,
      );
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách đơn hàng."));
    } finally {
      setIsLoading(false);
    }
  }, [page, keyword, status, paymentMethod]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <ClipboardList className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Quản lý đơn hàng
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Theo dõi đơn hàng, xử lý trạng thái và xác nhận thanh toán.
        </p>
      </div>

      <Card padding="none">
        <div className="grid gap-3 border-b border-border p-4 md:grid-cols-3">
          <SearchInput
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setPage(1);
            }}
            onClear={() => {
              setKeyword("");
              setPage(1);
            }}
            placeholder="Tìm theo mã đơn hoặc người nhận..."
          />
          <Select
            options={STATUS_OPTIONS}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo trạng thái đơn hàng"
          />
          <Select
            options={PAYMENT_METHOD_OPTIONS}
            value={paymentMethod}
            onChange={(event) => {
              setPaymentMethod(event.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo phương thức thanh toán"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" variant="rounded" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Không thể tải đơn hàng"
            description={error}
            action={
              <Button
                variant="secondary"
                onClick={() => void load()}
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              >
                Thử lại
              </Button>
            }
          />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="Chưa có đơn hàng nào"
            description="Đơn hàng mới từ khách sẽ xuất hiện tại đây."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Tổng tiền</TableHead>
                  <TableHead>Phương thức</TableHead>
                  <TableHead>Thanh toán</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <span className="font-medium text-text-primary">{order.orderCode}</span>
                    </TableCell>
                    <TableCell>
                      <div className="text-text-primary">{order.customer?.fullName ?? "—"}</div>
                      <div className="text-xs text-text-tertiary">{order.customer?.phone ?? "—"}</div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[16rem] truncate text-text-primary">
                        {order.firstItemName ?? "—"}
                      </div>
                      <div className="text-xs text-text-tertiary">Số lượng: {order.totalQuantity}</div>
                    </TableCell>
                    <TableCell className="font-medium text-text-primary">
                      {formatCurrency(order.totalAmount)}
                    </TableCell>
                    <TableCell>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</TableCell>
                    <TableCell>
                      {order.paymentStatus ? (
                        <StatusBadge kind="payment" code={order.paymentStatus} />
                      ) : (
                        <span className="text-text-tertiary">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="order" code={order.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(ROUTES.admin.orderDetail(order.id))}
                        leftIcon={<ClipboardList className="h-4 w-4" aria-hidden="true" />}
                      >
                        Xem chi tiết
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between gap-3 border-t border-border p-4">
              <p className="text-sm text-text-tertiary">
                Tổng {data.pagination.totalItems} đơn hàng
              </p>
              <Pagination
                page={data.pagination.page}
                totalPages={data.pagination.totalPages}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
