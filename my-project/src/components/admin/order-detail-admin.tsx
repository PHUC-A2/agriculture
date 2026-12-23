"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ClipboardList, CreditCard, RotateCcw, X, XCircle } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/constants/statuses";
import type { OrderStatusCode } from "@/constants/statuses";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { AdminOrderDetailDto } from "@/models/admin.model";
import { ProductImage } from "@/components/products";
import { OrderStatusTimeline } from "@/components/orders";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Select,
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

const COD_STATUS_OPTIONS = (["PAID", "FAILED", "REFUNDED"] as const).map((value) => ({
  value,
  label: PAYMENT_STATUS_LABELS[value],
}));

export interface OrderDetailAdminProps {
  orderId: string;
}

/**
 * Chi tiết đơn hàng phía quản trị (T09.1–T09.2 — UC21–UC22).
 * Cho phép chuyển trạng thái theo quy trình, hủy đơn và xác nhận thanh toán (QR/COD).
 */
export function OrderDetailAdmin({ orderId }: OrderDetailAdminProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [order, setOrder] = useState<AdminOrderDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [transitionTarget, setTransitionTarget] = useState<OrderStatusCode | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [paymentConfirmReceived, setPaymentConfirmReceived] = useState<boolean | null>(null);
  const [codOpen, setCodOpen] = useState(false);
  const [codStatus, setCodStatus] = useState<(typeof COD_STATUS_OPTIONS)[number]["value"]>("PAID");

  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await apiRequest<AdminOrderDetailDto>(API_ROUTES.admin.order(orderId));
      setOrder(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải chi tiết đơn hàng."));
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setNote("");
    setBankReference("");
    setAmount("");
  };

  const openTransition = (status: OrderStatusCode) => {
    resetForm();
    setTransitionTarget(status);
  };

  const openCancel = () => {
    resetForm();
    setCancelOpen(true);
  };

  const openPaymentConfirm = (received: boolean) => {
    resetForm();
    setAmount(received ? String(order?.payment?.amount ?? "") : "");
    setPaymentConfirmReceived(received);
  };

  const openCod = () => {
    resetForm();
    setCodStatus("PAID");
    setCodOpen(true);
  };

  const handleStatusChange = async () => {
    if (!transitionTarget) return;
    setSubmitting(true);
    try {
      await apiRequest(API_ROUTES.admin.orderStatus(orderId), {
        method: "PATCH",
        body: { status: transitionTarget, note: note.trim() },
      });
      toast({
        variant: "success",
        title: `Đã chuyển sang "${ORDER_STATUS_LABELS[transitionTarget]}"`,
      });
      setTransitionTarget(null);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể chuyển trạng thái",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    setSubmitting(true);
    try {
      await apiRequest(API_ROUTES.admin.orderCancel(orderId), {
        method: "POST",
        body: { note: note.trim() },
      });
      toast({ variant: "success", title: "Đã hủy đơn hàng" });
      setCancelOpen(false);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể hủy đơn hàng",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentConfirm = async () => {
    if (paymentConfirmReceived === null) return;
    setSubmitting(true);
    try {
      const received = paymentConfirmReceived;
      const parsedAmount = received && amount.trim() !== "" ? Number(amount) : undefined;
      await apiRequest(API_ROUTES.admin.orderPaymentConfirm(orderId), {
        method: "POST",
        body: {
          received,
          amount: parsedAmount,
          bankReference: bankReference.trim(),
          note: note.trim(),
        },
      });
      toast({
        variant: "success",
        title: received ? "Đã xác nhận nhận tiền" : "Đã ghi nhận chưa nhận tiền",
      });
      setPaymentConfirmReceived(null);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể xác nhận thanh toán",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCodUpdate = async () => {
    setSubmitting(true);
    try {
      await apiRequest(API_ROUTES.admin.orderPayment(orderId), {
        method: "PATCH",
        body: { status: codStatus, bankReference: bankReference.trim(), note: note.trim() },
      });
      toast({
        variant: "success",
        title: `Đã cập nhật thanh toán: ${PAYMENT_STATUS_LABELS[codStatus]}`,
      });
      setCodOpen(false);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể cập nhật thanh toán",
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
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <Skeleton className="h-64 w-full" variant="rounded" />
          <Skeleton className="h-64 w-full" variant="rounded" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <Card>
        <EmptyState
          title="Không thể tải đơn hàng"
          description={error ?? "Đơn hàng không tồn tại."}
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

  const payment = order.payment;
  const hasBankSnapshot =
    payment !== null &&
    Boolean(payment.bankCode || payment.bankName || payment.accountNumber || payment.accountName);

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.push(ROUTES.admin.orders)}
          className="mb-1 inline-flex items-center gap-1 text-sm text-text-tertiary transition-colors duration-150 hover:text-primary-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Danh sách đơn hàng
        </button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
              <ClipboardList className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
              Đơn hàng {order.orderCode}
            </h1>
            <p className="mt-1 text-sm text-text-tertiary">
              Đặt ngày {formatDateTime(order.createdAt)}
            </p>
          </div>
          <StatusBadge kind="order" code={order.status} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle>Khách hàng & người nhận</CardTitle>
              {payment && <StatusBadge kind="payment" code={payment.status} />}
            </CardHeader>
            <CardContent className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-text-tertiary">Tài khoản khách hàng</p>
                  <p className="text-sm font-medium text-text-primary">
                    {order.customer?.fullName ?? "—"}
                  </p>
                  <p className="text-sm text-text-secondary">{order.customer?.email ?? "—"}</p>
                  <p className="text-sm text-text-secondary">{order.customer?.phone ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-text-tertiary">Người nhận</p>
                  <p className="text-sm font-medium text-text-primary">{order.recipientName}</p>
                  <p className="text-sm text-text-secondary">{order.recipientPhone}</p>
                  <p className="text-sm text-text-tertiary">{order.shippingAddress}</p>
                </div>
              </div>
              {order.note && (
                <div className="rounded-md bg-surface-secondary px-3 py-2 text-sm text-text-secondary">
                  <span className="font-medium text-text-primary">Ghi chú: </span>
                  {order.note}
                </div>
              )}
              <div className="grid gap-2 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs text-text-tertiary">Xác nhận</p>
                  <p className="text-text-secondary">
                    {order.confirmedAt ? formatDateTime(order.confirmedAt) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-tertiary">Giao hàng</p>
                  <p className="text-text-secondary">
                    {order.deliveredAt ? formatDateTime(order.deliveredAt) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-tertiary">Hủy</p>
                  <p className="text-text-secondary">
                    {order.cancelledAt ? formatDateTime(order.cancelledAt) : "—"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card padding="none">
            <div className="border-b border-border p-5">
              <CardTitle>Sản phẩm trong đơn</CardTitle>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Đơn giá</TableHead>
                  <TableHead>Số lượng</TableHead>
                  <TableHead className="text-right">Thành tiền</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ProductImage
                          src={item.productImage}
                          alt={item.productName}
                          className="h-11 w-11 shrink-0 rounded-md border border-border"
                        />
                        <span className="font-medium text-text-primary">{item.productName}</span>
                      </div>
                    </TableCell>
                    <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                    <TableCell>
                      {item.quantity} {item.unit}
                    </TableCell>
                    <TableCell className="text-right font-medium text-text-primary">
                      {formatCurrency(item.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Trạng thái đơn hàng</CardTitle>
            </CardHeader>
            <CardContent className="mt-4">
              <OrderStatusTimeline history={order.statusHistory} />
            </CardContent>
          </Card>

          {payment && payment.histories.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Lịch sử thanh toán</CardTitle>
              </CardHeader>
              <CardContent className="mt-4 space-y-4">
                {payment.histories.map((history) => (
                  <div key={history.id} className="border-l border-border pl-4">
                    <p className="text-sm font-medium text-text-primary">
                      {history.oldStatus
                        ? `${PAYMENT_STATUS_LABELS[history.oldStatus as keyof typeof PAYMENT_STATUS_LABELS]} → `
                        : ""}
                      {PAYMENT_STATUS_LABELS[history.newStatus]}
                    </p>
                    <p className="text-xs text-text-tertiary">
                      {history.changedByName ?? "Hệ thống"} · {formatDateTime(history.createdAt)}
                    </p>
                    <p className="mt-0.5 text-sm text-text-secondary">
                      Thao tác: {history.action}
                      {history.amount !== null ? ` · ${formatCurrency(history.amount)}` : ""}
                    </p>
                    {history.bankReference && (
                      <p className="text-sm text-text-secondary">
                        Mã giao dịch: {history.bankReference}
                      </p>
                    )}
                    {history.note && (
                      <p className="mt-0.5 text-sm text-text-secondary">{history.note}</p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tổng kết đơn hàng</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Tạm tính</span>
                <span className="font-medium text-text-primary">{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Phí vận chuyển</span>
                <span className="font-medium text-text-primary">
                  {order.shippingFee === 0 ? "Miễn phí" : formatCurrency(order.shippingFee)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="text-sm text-text-secondary">Tổng cộng</span>
                <span className="text-lg font-semibold text-primary-700">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Thao tác đơn hàng</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 space-y-4">
              {order.allowedTransitions.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-text-secondary">Chuyển trạng thái</p>
                  <div className="flex flex-wrap gap-2">
                    {order.allowedTransitions.map((status) => (
                      <Button
                        key={status}
                        variant="secondary"
                        size="sm"
                        onClick={() => openTransition(status)}
                        leftIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                      >
                        Chuyển sang {ORDER_STATUS_LABELS[status]}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {payment && payment.paymentMethod === "QR" && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-text-secondary">Xác nhận thanh toán QR</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => openPaymentConfirm(true)}
                      leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
                    >
                      Đã nhận tiền
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openPaymentConfirm(false)}
                      leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
                    >
                      Chưa nhận tiền
                    </Button>
                  </div>
                </div>
              )}

              {payment && payment.paymentMethod === "COD" && payment.status !== "PAID" && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-text-secondary">
                    Xác nhận thu tiền COD
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={openCod}
                    leftIcon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
                  >
                    Cập nhật thanh toán
                  </Button>
                </div>
              )}

              {order.canCancel && (
                <div className="border-t border-border pt-4">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={openCancel}
                    leftIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
                  >
                    Hủy đơn
                  </Button>
                </div>
              )}

              {order.allowedTransitions.length === 0 &&
                !order.canCancel &&
                !(payment && payment.paymentMethod === "QR") &&
                !(payment && payment.paymentMethod === "COD" && payment.status !== "PAID") && (
                  <p className="text-sm text-text-tertiary">
                    Không có thao tác nào khả dụng cho đơn hàng này.
                  </p>
                )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Thanh toán</CardTitle>
            </CardHeader>
            <CardContent className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Phương thức</span>
                <span className="font-medium text-text-primary">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </span>
              </div>
              {payment ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-text-secondary">Trạng thái</span>
                    <StatusBadge kind="payment" code={payment.status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-text-secondary">Số tiền</span>
                    <span className="font-medium text-text-primary">
                      {formatCurrency(payment.amount)}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-text-tertiary">Nội dung chuyển khoản</p>
                    <p className="text-text-secondary">{payment.transferContent}</p>
                  </div>
                  {payment.bankReference && (
                    <div>
                      <p className="text-xs text-text-tertiary">Mã giao dịch</p>
                      <p className="text-text-secondary">{payment.bankReference}</p>
                    </div>
                  )}
                  {payment.paidAt && (
                    <div>
                      <p className="text-xs text-text-tertiary">Thời điểm thanh toán</p>
                      <p className="text-text-secondary">{formatDateTime(payment.paidAt)}</p>
                    </div>
                  )}
                  {payment.confirmedByName && (
                    <div>
                      <p className="text-xs text-text-tertiary">Người xác nhận</p>
                      <p className="text-text-secondary">{payment.confirmedByName}</p>
                    </div>
                  )}
                  {hasBankSnapshot && (
                    <div className="rounded-md bg-surface-secondary px-3 py-2">
                      <p className="text-xs text-text-tertiary">Ngân hàng nhận</p>
                      <p className="text-text-secondary">
                        {[payment.bankName, payment.bankCode].filter(Boolean).join(" · ")}
                      </p>
                      <p className="text-text-secondary">{payment.accountNumber}</p>
                      <p className="text-text-secondary">{payment.accountName}</p>
                    </div>
                  )}
                  {payment.qrCodeUrl && (
                    <div className="space-y-2">
                      <p className="text-xs text-text-tertiary">Mã QR chuyển khoản</p>
                      <ProductImage
                        src={payment.qrCodeUrl}
                        alt="Mã QR chuyển khoản"
                        className="h-48 w-48 rounded-md border border-border bg-surface"
                      />
                    </div>
                  )}
                </>
              ) : (
                <p className="text-text-tertiary">Đơn hàng chưa có thông tin thanh toán.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={transitionTarget !== null}
        onClose={() => (submitting ? undefined : setTransitionTarget(null))}
        title="Chuyển trạng thái đơn hàng"
        description={
          transitionTarget
            ? `Chuyển đơn sang trạng thái "${ORDER_STATUS_LABELS[transitionTarget]}".`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setTransitionTarget(null)}
              disabled={submitting}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              Hủy
            </Button>
            <Button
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

      <Modal
        open={cancelOpen}
        onClose={() => (submitting ? undefined : setCancelOpen(false))}
        title="Hủy đơn hàng"
        description="Đơn hàng sẽ được hủy và tồn kho được hoàn lại (nếu chưa giao)."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCancelOpen(false)}
              disabled={submitting}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={submitting}
              onClick={() => void handleCancel()}
              leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
            >
              Xác nhận hủy
            </Button>
          </>
        }
      >
        <Textarea
          label="Lý do hủy (không bắt buộc)"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
        />
      </Modal>

      <Modal
        open={paymentConfirmReceived !== null}
        onClose={() => (submitting ? undefined : setPaymentConfirmReceived(null))}
        title={
          paymentConfirmReceived ? "Xác nhận đã nhận tiền" : "Ghi nhận chưa nhận tiền"
        }
        description={
          paymentConfirmReceived
            ? "Xác nhận đơn hàng đã nhận đủ tiền chuyển khoản."
            : "Ghi nhận đơn hàng chưa nhận được tiền chuyển khoản."
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPaymentConfirmReceived(null)}
              disabled={submitting}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              Hủy
            </Button>
            <Button
              isLoading={submitting}
              onClick={() => void handlePaymentConfirm()}
              leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
            >
              Xác nhận
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {paymentConfirmReceived && (
            <Input
              label="Số tiền đã nhận (VND)"
              type="number"
              min={0}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              hint="Mặc định bằng số tiền của đơn hàng."
            />
          )}
          <Input
            label="Mã giao dịch (không bắt buộc)"
            value={bankReference}
            onChange={(event) => setBankReference(event.target.value)}
          />
          <Textarea
            label="Ghi chú (không bắt buộc)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
          />
        </div>
      </Modal>

      <Modal
        open={codOpen}
        onClose={() => (submitting ? undefined : setCodOpen(false))}
        title="Cập nhật thanh toán COD"
        description="Xác nhận thu tiền khi giao hàng hoặc điều chỉnh trạng thái thanh toán."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCodOpen(false)}
              disabled={submitting}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              Hủy
            </Button>
            <Button
              isLoading={submitting}
              onClick={() => void handleCodUpdate()}
              leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
            >
              Xác nhận
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select
            label="Trạng thái thanh toán"
            options={COD_STATUS_OPTIONS}
            value={codStatus}
            onChange={(event) =>
              setCodStatus(event.target.value as (typeof COD_STATUS_OPTIONS)[number]["value"])
            }
          />
          <Input
            label="Mã giao dịch (không bắt buộc)"
            value={bankReference}
            onChange={(event) => setBankReference(event.target.value)}
          />
          <Textarea
            label="Ghi chú (không bắt buộc)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
          />
        </div>
      </Modal>
    </div>
  );
}
