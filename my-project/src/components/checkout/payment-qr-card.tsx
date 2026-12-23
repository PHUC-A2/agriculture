"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { PAYMENT_STATUS_LABELS } from "@/constants/statuses";
import { formatCurrency } from "@/lib/utils";
import type { OrderPaymentSummaryDto } from "@/models/order.model";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";

export interface PaymentQrCardProps {
  payment: OrderPaymentSummaryDto;
  className?: string;
}

function InfoRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="shrink-0 text-text-secondary">{label}</span>
      <span className={strong ? "font-semibold text-primary-700" : "text-right font-medium text-text-primary"}>
        {value}
      </span>
    </div>
  );
}

/**
 * Khối hiển thị thông tin thanh toán QR của đơn (T06.1 — UC13).
 * Toàn bộ số tiền/nội dung lấy từ snapshot của đơn ở Database — USER không sửa được.
 * Dùng chung cho trang `/checkout` và `/account/orders/[id]`.
 */
export function PaymentQrCard({ payment, className }: PaymentQrCardProps) {
  const [copied, setCopied] = useState(false);

  const copyContent = async () => {
    try {
      await navigator.clipboard.writeText(payment.transferContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Trình duyệt chặn clipboard — người dùng có thể sao chép thủ công.
    }
  };

  const bankLabel = payment.bankName || payment.bankCode || "—";

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle>Thanh toán chuyển khoản QR</CardTitle>
        <Badge variant={payment.status === "PAID" ? "success" : "warning"} dot>
          {PAYMENT_STATUS_LABELS[payment.status]}
        </Badge>
      </CardHeader>
      <CardContent className="mt-4 space-y-4">
        {payment.qrCodeUrl && (
          <div className="flex justify-center">
            {/* Ảnh QR sinh từ VietQR (miền ngoài) nên dùng thẻ img thuần thay vì next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={payment.qrCodeUrl}
              alt={`Mã QR thanh toán cho đơn ${payment.transferContent}`}
              className="h-56 w-56 rounded-md border border-border bg-surface object-contain"
            />
          </div>
        )}

        <div className="space-y-2 rounded-md bg-surface-secondary p-3">
          <InfoRow label="Ngân hàng" value={bankLabel} />
          <InfoRow label="Số tài khoản" value={payment.accountNumber ?? "—"} />
          <InfoRow label="Chủ tài khoản" value={payment.accountName ?? "—"} />
          <InfoRow label="Số tiền" value={formatCurrency(payment.amount)} strong />
        </div>

        <div className="space-y-1.5">
          <p className="text-sm text-text-secondary">Nội dung chuyển khoản</p>
          <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-secondary px-3 py-2">
            <code className="truncate font-mono text-sm font-medium text-text-primary">
              {payment.transferContent}
            </code>
            <button
              type="button"
              onClick={() => void copyContent()}
              aria-label="Sao chép nội dung chuyển khoản"
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary-700 transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Đã sao chép" : "Sao chép"}
            </button>
          </div>
          <p className="text-xs text-text-tertiary">
            Vui lòng giữ nguyên số tiền và nội dung chuyển khoản để hệ thống đối chiếu đơn hàng chính xác.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
