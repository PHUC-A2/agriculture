"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, UserCircle, Users } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { USER_STATUS_LABELS } from "@/constants/statuses";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import type { AdminCustomerListItemDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import {
  Badge,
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
  ...Object.entries(USER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

/**
 * Quản lý khách hàng (T09.3 — UC23): danh sách tài khoản USER + tìm kiếm/lọc/phân trang.
 * Chi tiết, sửa hồ sơ và khóa/mở khóa/xóa tài khoản nằm ở trang riêng `/admin/users/[id]`.
 */
export function CustomerManager() {
  const router = useRouter();

  const [data, setData] = useState<Paginated<AdminCustomerListItemDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (status) params.set("status", status);
      const result = await apiRequest<Paginated<AdminCustomerListItemDto>>(
        `${API_ROUTES.admin.users}?${params.toString()}`,
      );
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách khách hàng."));
    } finally {
      setIsLoading(false);
    }
  }, [page, keyword, status]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <Users className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Quản lý khách hàng
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Xem hồ sơ, lịch sử mua hàng, sửa thông tin và khóa/mở khóa/xóa tài khoản khách hàng.
        </p>
      </div>

      <Card padding="none">
        <div className="grid gap-3 border-b border-border p-4 md:grid-cols-2">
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
            placeholder="Tìm theo tên, email hoặc số điện thoại..."
          />
          <Select
            options={STATUS_OPTIONS}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo trạng thái tài khoản"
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
            title="Không thể tải khách hàng"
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
            title="Chưa có khách hàng nào"
            description="Tài khoản khách hàng đăng ký mới sẽ xuất hiện tại đây."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Số điện thoại</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Số đơn</TableHead>
                  <TableHead>Xác minh email</TableHead>
                  <TableHead>Đăng nhập gần nhất</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell className="font-medium text-text-primary">
                      {customer.fullName}
                    </TableCell>
                    <TableCell>{customer.email}</TableCell>
                    <TableCell>{customer.phone ?? "—"}</TableCell>
                    <TableCell>
                      <StatusBadge kind="user" code={customer.status} />
                    </TableCell>
                    <TableCell>{customer.orderCount}</TableCell>
                    <TableCell>
                      <Badge variant={customer.emailVerified ? "success" : "neutral"}>
                        {customer.emailVerified ? "Đã xác minh" : "Chưa xác minh"}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {customer.lastLoginAt ? formatDateTime(customer.lastLoginAt) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(ROUTES.admin.userDetail(customer.id))}
                        leftIcon={<UserCircle className="h-4 w-4" aria-hidden="true" />}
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
                Tổng {data.pagination.totalItems} khách hàng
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
