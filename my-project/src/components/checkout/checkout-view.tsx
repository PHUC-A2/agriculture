"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, ClipboardList, CreditCard, MapPin, RotateCcw, ShoppingBag } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { PAYMENT_METHOD_LABELS, type PaymentMethodCode } from "@/constants/statuses";
import { ApiClientError, apiRequest, getErrorMessage } from "@/lib/api-client";
import { cn, formatCurrency } from "@/lib/utils";
import { createOrderSchema } from "@/validators/order.schema";
import type { AddressDto } from "@/models/address.model";
import type { OrderDetailDto } from "@/models/order.model";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Radio,
  RadioGroup,
  Skeleton,
  Textarea,
  useToast,
} from "@/components/ui";
import { useCart } from "@/components/cart";
import { ProductImage } from "@/components/products/product-image";
import { PaymentQrCard } from "./payment-qr-card";

const PRIMARY_LINK =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary-600 px-5 text-base font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";

const PAYMENT_OPTIONS = [
  {
    value: "QR",
    label: PAYMENT_METHOD_LABELS.QR,
    description: "Quét mã VietQR để chuyển khoản, đơn được xác nhận sau khi ADMIN kiểm tra thanh toán.",
  },
  {
    value: "COD",
    label: PAYMENT_METHOD_LABELS.COD,
    description: "Thanh toán bằng tiền mặt cho người giao hàng khi nhận được hàng.",
  },
];

/**
 * Trang thanh toán & đặt hàng (T05.4 + T06.1 + T06.2 — UC12–UC14).
 * Đọc giỏ từ `useCart`, thông tin nhận hàng từ sổ địa chỉ; tổng tiền luôn do máy chủ tính lại.
 */
export function CheckoutView() {
  const { cart, isLoading: cartLoading, error: cartError, refresh } = useCart();
  const { toast } = useToast();

  const [addresses, setAddresses] = useState<AddressDto[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [addressesError, setAddressesError] = useState<string | null>(null);

  const [selectedAddressId, setSelectedAddressId] = useState("manual");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>("COD");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderDetailDto | null>(null);

  const loadAddresses = useCallback(async () => {
    setAddressesLoading(true);
    setAddressesError(null);
    try {
      const data = await apiRequest<{ addresses: AddressDto[] }>(API_ROUTES.accountAddresses);
      setAddresses(data.addresses);
      const preferred = data.addresses.find((address) => address.isDefault) ?? data.addresses[0];
      setSelectedAddressId(preferred ? preferred.id : "manual");
    } catch (err) {
      setAddressesError(getErrorMessage(err, "Không thể tải sổ địa chỉ."));
    } finally {
      setAddressesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const selectedAddress = useMemo(
    () => addresses.find((address) => address.id === selectedAddressId) ?? null,
    [addresses, selectedAddressId],
  );

  useEffect(() => {
    if (selectedAddress) {
      setRecipientName(selectedAddress.recipientName);
      setRecipientPhone(selectedAddress.phone);
      setShippingAddress(selectedAddress.fullAddress);
    } else {
      setRecipientName("");
      setRecipientPhone("");
      setShippingAddress("");
    }
  }, [selectedAddress]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = createOrderSchema.safeParse({
      recipientName,
      recipientPhone,
      shippingAddress,
      note,
      paymentMethod,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const order = await apiRequest<OrderDetailDto>(API_ROUTES.orders, {
        method: "POST",
        body: parsed.data,
      });
      setCreatedOrder(order);
      toast({
        variant: "success",
        title: "Đặt hàng thành công",
        description: `Mã đơn hàng của bạn là ${order.orderCode}.`,
      });
      await refresh();
    } catch (err) {
      if (err instanceof ApiClientError) setErrors(err.fieldErrors());
      toast({ variant: "error", title: "Đặt hàng thất bại", description: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return <CheckoutSuccess order={createdOrder} />;
  }

  if (cartLoading || addressesLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Skeleton variant="rounded" className="h-64 w-full" />
          <Skeleton variant="rounded" className="h-40 w-full" />
        </div>
        <Skeleton variant="rounded" className="h-80 w-full" />
      </div>
    );
  }

  if (cartError) {
    return (
      <Card>
        <EmptyState
          title="Không thể tải giỏ hàng"
          description={cartError}
          action={
            <Button
              variant="secondary"
              onClick={() => void refresh()}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Thử lại
            </Button>
          }
        />
      </Card>
    );
  }

  if (cart.items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" aria-hidden="true" />}
          title="Giỏ hàng đang trống"
          description="Bạn cần có sản phẩm trong giỏ hàng trước khi tiến hành đặt hàng."
          action={
            <Link href={ROUTES.public.products} className={PRIMARY_LINK}>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Xem sản phẩm
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <form className="grid gap-6 lg:grid-cols-[1fr_360px]" onSubmit={handleSubmit} noValidate>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Thông tin nhận hàng</CardTitle>
          </CardHeader>
          <CardContent className="mt-4 space-y-4">
            {addressesError ? (
              <div className="flex items-center justify-between gap-3 rounded-md bg-warning/10 px-3 py-2 text-sm text-warning">
                <span>{addressesError}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void loadAddresses()}
                  leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                >
                  Thử lại
                </Button>
              </div>
            ) : null}

            {addresses.length > 0 && (
              <div className="space-y-3">
                {addresses.map((address) => {
                  const selected = selectedAddressId === address.id;
                  return (
                    <div
                      key={address.id}
                      onClick={() => setSelectedAddressId(address.id)}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors duration-150",
                        selected ? "border-primary-500 bg-primary-50" : "border-border hover:border-border-strong",
                      )}
                    >
                      <Radio
                        name="shippingAddress"
                        value={address.id}
                        checked={selected}
                        onChange={() => setSelectedAddressId(address.id)}
                        label={
                          <span className="flex flex-col gap-0.5">
                            <span className="flex items-center gap-2 font-medium text-text-primary">
                              {address.recipientName}
                              {address.isDefault && (
                                <Badge variant="primary" size="sm">
                                  Mặc định
                                </Badge>
                              )}
                            </span>
                            <span className="text-sm text-text-secondary">{address.phone}</span>
                            <span className="text-sm text-text-tertiary">{address.fullAddress}</span>
                          </span>
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <div
              onClick={() => setSelectedAddressId("manual")}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors duration-150",
                selectedAddressId === "manual"
                  ? "border-primary-500 bg-primary-50"
                  : "border-border hover:border-border-strong",
              )}
            >
              <Radio
                name="shippingAddress"
                value="manual"
                checked={selectedAddressId === "manual"}
                onChange={() => setSelectedAddressId("manual")}
                label={
                  <span className="font-medium text-text-primary">
                    {addresses.length > 0 ? "Giao đến địa chỉ khác" : "Nhập địa chỉ nhận hàng"}
                  </span>
                }
              />
            </div>

            {selectedAddressId === "manual" && (
              <div className="space-y-4 rounded-md border border-dashed border-border p-4">
                <Input
                  label="Tên người nhận"
                  required
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  error={errors.recipientName}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  autoComplete="name"
                />
                <Input
                  label="Số điện thoại"
                  required
                  value={recipientPhone}
                  onChange={(event) => setRecipientPhone(event.target.value)}
                  error={errors.recipientPhone}
                  placeholder="Ví dụ: 0912345678"
                  inputMode="tel"
                  autoComplete="tel"
                />
                <Input
                  label="Địa chỉ giao hàng"
                  required
                  value={shippingAddress}
                  onChange={(event) => setShippingAddress(event.target.value)}
                  error={errors.shippingAddress}
                  placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                />
              </div>
            )}

            <Textarea
              label="Ghi chú đơn hàng"
              hint="Không bắt buộc"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              error={errors.note}
              placeholder="Ví dụ: giao hàng trong giờ hành chính"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Phương thức thanh toán</CardTitle>
          </CardHeader>
          <CardContent className="mt-4">
            <RadioGroup
              name="paymentMethod"
              value={paymentMethod}
              onChange={(value) => setPaymentMethod(value as PaymentMethodCode)}
              options={PAYMENT_OPTIONS}
            />
            {paymentMethod === "QR" && (
              <p className="mt-3 rounded-md bg-info/10 px-3 py-2 text-sm text-info">
                Sau khi đặt hàng, mã QR và nội dung chuyển khoản sẽ hiển thị để bạn thanh toán.
              </p>
            )}
            {paymentMethod === "COD" && (
              <p className="mt-3 rounded-md bg-info/10 px-3 py-2 text-sm text-info">
                Bạn thanh toán bằng tiền mặt cho người giao hàng khi nhận được hàng.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit lg:sticky lg:top-[86px]">
        <CardHeader>
          <CardTitle>Đơn hàng của bạn</CardTitle>
        </CardHeader>
        <CardContent className="mt-4 space-y-4">
          <ul className="space-y-3">
            {cart.items.map((item) => (
              <li key={item.id} className="flex gap-3">
                <ProductImage
                  src={item.thumbnailUrl}
                  alt={item.productName}
                  className="h-14 w-14 shrink-0 rounded-md"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm text-text-primary">{item.productName}</p>
                  <p className="text-xs text-text-tertiary">
                    {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                </div>
                <span className="text-sm font-medium text-text-primary">
                  {formatCurrency(item.subtotal)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">Tạm tính</span>
              <span className="font-medium text-text-primary">{formatCurrency(cart.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">Phí vận chuyển</span>
              <span className="font-medium text-text-primary">Miễn phí</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-2">
              <span className="text-sm text-text-secondary">Tổng cộng</span>
              <span className="text-lg font-semibold text-primary-700">
                {formatCurrency(cart.subtotal)}
              </span>
            </div>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            isLoading={submitting}
            leftIcon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
          >
            Đặt hàng
          </Button>
          <p className="text-xs text-text-tertiary">
            Tổng tiền được hệ thống tính lại từ giá trong cơ sở dữ liệu khi bạn đặt hàng.
          </p>
        </CardContent>
      </Card>
    </form>
  );
}

/** Màn hình xác nhận sau khi đặt hàng, kèm QR nếu chọn phương thức chuyển khoản (T06.1). */
function CheckoutSuccess({ order }: { order: OrderDetailDto }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <EmptyState
          icon={<CheckCircle2 className="h-7 w-7 text-success" aria-hidden="true" />}
          title="Đặt hàng thành công"
          description={`Cảm ơn bạn! Đơn hàng ${order.orderCode} đã được ghi nhận và đang chờ xác nhận.`}
        />
        <div className="flex flex-col justify-center gap-3 border-t border-border px-6 py-4 sm:flex-row">
          <Link href={ROUTES.user.orderDetail(order.id)} className={PRIMARY_LINK + " sm:w-auto"}>
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            Xem chi tiết đơn hàng
          </Link>
          <Link
            href={ROUTES.public.products}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border-strong px-5 text-base font-medium text-text-primary transition-colors duration-150 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Tiếp tục mua sắm
          </Link>
        </div>
      </Card>

      {order.paymentMethod === "QR" && order.payment ? (
        <PaymentQrCard payment={order.payment} />
      ) : (
        <Card padding="sm">
          <div className="flex items-start gap-3 p-2 text-sm text-text-secondary">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-text-tertiary" aria-hidden="true" />
            <div>
              <p className="font-medium text-text-primary">
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </p>
              <p className="mt-1">
                Bạn sẽ thanh toán khi nhận được hàng. Trạng thái thanh toán hiện tại là “Chờ thanh toán”.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
