"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Lock, RotateCcw, Unlock, UserCircle, X } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { ORDER_STATUS_LABELS } from "@/constants/statuses";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { AdminCustomerDetailDto } from "@/models/admin.model";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Modal,
  Skeleton,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useToast,
} from "@/components/ui";

type CustomerStatus = "ACTIVE" | "LOCKED";

export interface CustomerDetailAdminProps {
  userId: string;
}

/**
 * Hồ sơ khách hàng phía quản trị (T09.3 — UC23):
 * thông tin tài khoản, thống kê đơn hàng, đơn gần đây và khóa/mở khóa tài khoản.
 */
export function CustomerDetailAdmin({ userId }: CustomerDetailAdminProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [customer, setCustomer] = useState<AdminCustomerDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusOpen, setStatusOpen] = useState(false);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await apiRequest<AdminCustomerDetailDto>(API_ROUTES.admin.user(userId));
      setCustomer(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải hồ sơ khách hàng."));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const openStatusChange = () => {
    setNote("");
    setStatusOpen(true);
  };

  const handleStatusChange = async () => {
    if (!customer) return;
    const nextStatus: CustomerStatus = customer.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    setSubmitting(true);
    try {
      const result = await apiRequest<{ status: CustomerStatus; revokedSessions: number }>(
        API_ROUTES.admin.userStatus(userId),
        { method: "PATCH", body: { status: nextStatus, note: note.trim() } },
      );
      const isLocking = nextStatus === "LOCKED";
      toast({
        variant: "success",
        title: isLocking ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản",
        description:
          isLocking && result.revokedSessions > 0
            ? `Đã thu hồi ${result.revokedSessions} phiên đăng nhập.`
            : undefined,
      });
      setStatusOpen(false);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể cập nhật trạng thái tài khoản",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-48 w-full" variant="rounded" />
        <Skeleton className="h-48 w-full" variant="rounded" />
      </div>
    );
  }

  if (error || !customer) {
    return (
      <Card>
        <EmptyState
          title="Không thể tải khách hàng"
          description={error ?? "Khách hàng không tồn tại."}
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
      </Card>
    );
  }

  const isActive = customer.status === "ACTIVE";

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.push(ROUTES.admin.users)}
          className="mb-1 inline-flex items-center gap-1 text-sm text-text-tertiary transition-colors duration-150 hover:text-primary-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Danh sách khách hàng
        </button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-4">
            <Avatar src={customer.avatarUrl} name={customer.fullName} size="lg" />
            <div>
              <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
                <UserCircle className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
                {customer.fullName}
              </h1>
              <p className="mt-1 text-sm text-text-tertiary">{customer.email}</p>
            </div>
          </div>
          <Button
            variant={isActive ? "danger" : "primary"}
            onClick={openStatusChange}
            leftIcon={
              isActive ? (
                <Lock className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Unlock className="h-4 w-4" aria-hidden="true" />
              )
            }
          >
            {isActive ? "Khóa tài khoản" : "Mở khóa tài khoản"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Hồ sơ khách hàng</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-text-tertiary">Họ tên</p>
                <p className="font-medium text-text-primary">{customer.fullName}</p>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Email</p>
                <p className="text-text-primary">{customer.email}</p>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Số điện thoại</p>
                <p className="text-text-primary">{customer.phone ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Trạng thái</p>
                <StatusBadge kind="user" code={customer.status} />
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Xác minh email</p>
                <Badge variant={customer.emailVerified ? "success" : "neutral"}>
                  {customer.emailVerified ? "Đã xác minh" : "Chưa xác minh"}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Đăng nhập gần nhất</p>
                <p className="text-text-primary">
                  {customer.lastLoginAt ? formatDateTime(customer.lastLoginAt) : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Ngày đăng ký</p>
                <p className="text-text-primary">{formatDateTime(customer.createdAt)}</p>
              </div>
            </CardContent>
          </Card>

          <Card padding="none">
            <div className="border-b border-border p-5">
              <CardTitle>Đơn hàng gần đây</CardTitle>
            </div>
            {customer.recentOrders.length === 0 ? (
              <EmptyState
                title="Chưa có đơn hàng"
                description="Khách hàng này chưa đặt đơn hàng nào."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã đơn</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Tổng tiền</TableHead>
                    <TableHead>Ngày tạo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customer.recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Link
                          href={ROUTES.admin.orderDetail(order.id)}
                          className="font-medium text-primary-700 hover:text-primary-800"
                        >
                          {order.orderCode}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge kind="order" code={order.status} />
                      </TableCell>
                      <TableCell className="font-medium text-text-primary">
                        {formatCurrency(order.totalAmount)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDateTime(order.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Thống kê mua hàng</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Tổng số đơn</span>
                <span className="font-medium text-text-primary">{customer.orderStats.total}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Tổng chi tiêu</span>
                <span className="font-medium text-text-primary">
                  {formatCurrency(customer.orderStats.totalSpent)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Phân bố theo trạng thái</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 space-y-2 text-sm">
              {Object.entries(ORDER_STATUS_LABELS).map(([status, label]) => (
                <div key={status} className="flex items-center justify-between">
                  <span className="text-text-secondary">{label}</span>
                  <span className="font-medium text-text-primary">
                    {customer.orderStats.byStatus[status as keyof typeof ORDER_STATUS_LABELS] ?? 0}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={statusOpen}
        onClose={() => (submitting ? undefined : setStatusOpen(false))}
        title={isActive ? "Khóa tài khoản" : "Mở khóa tài khoản"}
        description={
          isActive
            ? "Khách hàng sẽ không thể đăng nhập cho tới khi được mở khóa."
            : "Khách hàng sẽ có thể đăng nhập trở lại."
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setStatusOpen(false)}
              disabled={submitting}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              Hủy
            </Button>
            <Button
              variant={isActive ? "danger" : "primary"}
              isLoading={submitting}
              onClick={() => void handleStatusChange()}
              leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
            >
              Xác nhận
            </Button>
          </>
        }
      >
        <Textarea
          label="Ghi chú (không bắt buộc)"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
        />
      </Modal>
    </div>
  );
}
