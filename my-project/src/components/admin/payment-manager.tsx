"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, RotateCcw } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/constants/statuses";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { AdminPaymentListItemDto } from "@/models/admin.model";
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

const PAYMENT_METHOD_OPTIONS = [
  { value: "", label: "Tất cả phương thức" },
  ...Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label })),
];

const PAYMENT_STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  ...Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

/**
 * Quản lý thanh toán (T09.2 — UC22): danh sách giao dịch + tìm kiếm/lọc/phân trang.
 * Thao tác xác nhận thanh toán nằm ở trang chi tiết đơn hàng.
 */
export function PaymentManager() {
  const [data, setData] = useState<Paginated<AdminPaymentListItemDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (paymentMethod) params.set("paymentMethod", paymentMethod);
      if (status) params.set("status", status);
      const result = await apiRequest<Paginated<AdminPaymentListItemDto>>(
        `${API_ROUTES.admin.payments}?${params.toString()}`,
      );
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách thanh toán."));
    } finally {
      setIsLoading(false);
    }
  }, [page, keyword, paymentMethod, status]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <CreditCard className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Quản lý thanh toán
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Theo dõi giao dịch thanh toán và đối chiếu chuyển khoản.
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
            placeholder="Tìm theo mã đơn hoặc nội dung chuyển khoản..."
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
          <Select
            options={PAYMENT_STATUS_OPTIONS}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo trạng thái thanh toán"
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
            title="Không thể tải thanh toán"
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
            title="Chưa có giao dịch nào"
            description="Các khoản thanh toán của đơn hàng sẽ xuất hiện tại đây."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Phương thức</TableHead>
                  <TableHead>Số tiền</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Nội dung chuyển khoản</TableHead>
                  <TableHead>Mã giao dịch</TableHead>
                  <TableHead>Thời điểm thanh toán</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      <Link
                        href={ROUTES.admin.orderDetail(payment.orderId)}
                        className="font-medium text-primary-700 hover:text-primary-800"
                      >
                        {payment.orderCode}
                      </Link>
                    </TableCell>
                    <TableCell>{payment.customerName ?? "—"}</TableCell>
                    <TableCell>{PAYMENT_METHOD_LABELS[payment.paymentMethod]}</TableCell>
                    <TableCell className="font-medium text-text-primary">
                      {formatCurrency(payment.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="payment" code={payment.status} />
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[16rem] truncate">{payment.transferContent}</div>
                    </TableCell>
                    <TableCell>{payment.bankReference ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {payment.paidAt ? formatDateTime(payment.paidAt) : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(payment.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between gap-3 border-t border-border p-4">
              <p className="text-sm text-text-tertiary">
                Tổng {data.pagination.totalItems} giao dịch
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
