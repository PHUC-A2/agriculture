/**
 * QR thanh toán (VietQR / QR ngân hàng — KHÔNG dùng cổng thanh toán tự động).
 * Nội dung chuyển khoản riêng theo mã đơn: "THANHTOAN <mã đơn>".
 */

export const TRANSFER_CONTENT_PREFIX = "THANHTOAN";

/**
 * Sinh nội dung chuyển khoản từ mã đơn (USER không được tự sửa số tiền).
 * `prefix` lấy từ cấu hình `payment_settings.transfer_prefix`; mặc định `THANHTOAN`.
 * Ví dụ: orderCode = "NS202612230001" -> "THANHTOAN NS202612230001"
 */
export function buildTransferContent(orderCode: string, prefix: string = TRANSFER_CONTENT_PREFIX): string {
  return `${prefix} ${orderCode}`.trim();
}

export type VietQrInput = {
  bankCode: string;
  accountNumber: string;
  accountName?: string;
  amount?: number | bigint;
  transferContent: string;
  template?: string;
};

/**
 * Tạo URL ảnh VietQR từ cấu hình ngân hàng (payment_settings) và thông tin đơn hàng.
 */
export function buildVietQrUrl(input: VietQrInput): string {
  const template = input.template ?? "compact2";
  const base = `https://img.vietqr.io/image/${encodeURIComponent(input.bankCode)}-${encodeURIComponent(
    input.accountNumber,
  )}-${template}.png`;

  const params = new URLSearchParams();
  if (input.amount !== undefined) {
    params.set("amount", String(input.amount));
  }
  params.set("addInfo", input.transferContent);
  if (input.accountName) {
    params.set("accountName", input.accountName);
  }

  return `${base}?${params.toString()}`;
}
