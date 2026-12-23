"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { QrCode, RotateCcw, Save } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { ApiClientError, apiRequest, getErrorMessage } from "@/lib/api-client";
import { buildTransferContent, buildVietQrUrl } from "@/lib/qr-payment";
import type { AdminPaymentSettingsDto } from "@/models/admin.model";
import { ProductImage } from "@/components/products";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  EmptyState,
  Input,
  Skeleton,
  useToast,
} from "@/components/ui";

/** Mã đơn mẫu dùng để dựng ảnh xem trước QR. */
const SAMPLE_ORDER_CODE = "NS202612230001";
const SAMPLE_AMOUNT = 100000;
const DEFAULT_TRANSFER_PREFIX = "THANHTOAN";

/**
 * T10.3 — Biểu mẫu cấu hình thanh toán (UC26).
 * Đọc/ghi thông tin ngân hàng nhận tiền; ảnh xem trước QR dựng từ cấu hình đang nhập.
 */
export function PaymentSettingsForm() {
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [bankCode, setBankCode] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [transferPrefix, setTransferPrefix] = useState("");
  const [qrEnabled, setQrEnabled] = useState(true);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const applySettings = useCallback((data: AdminPaymentSettingsDto) => {
    setBankCode(data.bankCode);
    setBankName(data.bankName);
    setAccountNumber(data.accountNumber);
    setAccountName(data.accountName);
    setTransferPrefix(data.transferPrefix);
    setQrEnabled(data.qrEnabled);
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AdminPaymentSettingsDto>(API_ROUTES.admin.settingsPayment);
      applySettings(data);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải cấu hình thanh toán."));
    } finally {
      setIsLoading(false);
    }
  }, [applySettings]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});

    try {
      const updated = await apiRequest<AdminPaymentSettingsDto>(API_ROUTES.admin.settingsPayment, {
        method: "PATCH",
        body: { bankCode, bankName, accountNumber, accountName, transferPrefix, qrEnabled },
      });
      applySettings(updated);
      toast({ variant: "success", title: "Đã lưu cấu hình thanh toán" });
    } catch (err) {
      if (err instanceof ApiClientError) setFieldErrors(err.fieldErrors());
      toast({
        variant: "error",
        title: "Không thể lưu cấu hình thanh toán",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const qrPreviewUrl = useMemo(() => {
    if (!bankCode.trim() || !accountNumber.trim()) return null;
    return buildVietQrUrl({
      bankCode: bankCode.trim(),
      accountNumber: accountNumber.trim(),
      accountName: accountName.trim() || undefined,
      amount: SAMPLE_AMOUNT,
      transferContent: buildTransferContent(
        SAMPLE_ORDER_CODE,
        transferPrefix.trim() || DEFAULT_TRANSFER_PREFIX,
      ),
    });
  }, [bankCode, accountNumber, accountName, transferPrefix]);

  if (isLoading) {
    return (
      <Card>
        <Skeleton className="h-6 w-48" />
        <Skeleton variant="rounded" className="mt-4 h-10 w-full" />
        <Skeleton variant="rounded" className="mt-3 h-10 w-full" />
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <EmptyState
          title="Không thể tải cấu hình thanh toán"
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
      </Card>
    );
  }

  const sampleTransferContent = buildTransferContent(
    SAMPLE_ORDER_CODE,
    transferPrefix.trim() || DEFAULT_TRANSFER_PREFIX,
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Thông tin ngân hàng</CardTitle>
          <CardDescription>
            Tài khoản nhận tiền dùng để sinh mã QR chuyển khoản cho khách hàng.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Input
            label="Mã ngân hàng"
            value={bankCode}
            onChange={(event) => setBankCode(event.target.value)}
            error={fieldErrors.bankCode}
            hint="Mã VietQR, ví dụ: VCB, TCB, MB."
            placeholder="Ví dụ: VCB"
            required
          />
          <Input
            label="Tên ngân hàng"
            value={bankName}
            onChange={(event) => setBankName(event.target.value)}
            error={fieldErrors.bankName}
            placeholder="Ví dụ: Vietcombank"
            required
          />
          <Input
            label="Số tài khoản"
            value={accountNumber}
            onChange={(event) => setAccountNumber(event.target.value)}
            error={fieldErrors.accountNumber}
            placeholder="Ví dụ: 0123456789"
            required
          />
          <Input
            label="Tên chủ tài khoản"
            value={accountName}
            onChange={(event) => setAccountName(event.target.value)}
            error={fieldErrors.accountName}
            hint="Viết không dấu, ví dụ: NGUYEN VAN A."
            placeholder="Ví dụ: NGUYEN VAN A"
            required
          />
          <Input
            label="Tiền tố nội dung chuyển khoản"
            value={transferPrefix}
            onChange={(event) => setTransferPrefix(event.target.value)}
            error={fieldErrors.transferPrefix}
            hint="Ghép trước mã đơn, ví dụ: THANHTOAN NS202612230001."
            placeholder="Ví dụ: THANHTOAN"
            required
          />
          <div className="flex items-end">
            <Checkbox
              label="Bật mã QR chuyển khoản (VietQR)"
              checked={qrEnabled}
              onChange={(event) => setQrEnabled(event.target.checked)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Xem trước QR mẫu</CardTitle>
          <CardDescription>
            Hình ảnh dựng từ cấu hình đang nhập, dùng đơn hàng mẫu {SAMPLE_ORDER_CODE}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {qrPreviewUrl ? (
            <div className="flex flex-col items-center gap-3">
              <ProductImage
                src={qrPreviewUrl}
                alt="Xem trước mã QR chuyển khoản"
                className="h-56 w-56 rounded-md border border-border bg-white object-contain p-2"
              />
              <div className="text-center text-sm text-text-secondary">
                <p>
                  Nội dung chuyển khoản mẫu:{" "}
                  <span className="font-medium text-text-primary">{sampleTransferContent}</span>
                </p>
                <p className="mt-1 text-text-tertiary">Số tiền mẫu: 100.000 ₫</p>
              </div>
              {!qrEnabled ? (
                <p className="text-sm text-warning">
                  Mã QR đang tắt — khách hàng sẽ không thấy mã QR khi thanh toán.
                </p>
              ) : null}
            </div>
          ) : (
            <EmptyState
              icon={<QrCode className="h-6 w-6" aria-hidden="true" />}
              title="Chưa đủ thông tin để xem trước"
              description="Nhập mã ngân hàng và số tài khoản để xem trước mã QR."
            />
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          type="submit"
          isLoading={submitting}
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          Lưu cấu hình
        </Button>
      </div>
    </form>
  );
}
