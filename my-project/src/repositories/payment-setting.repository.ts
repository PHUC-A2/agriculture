import type { PaymentSetting } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `payment_settings` (T06.1 — UC13).
 * Bảng cấu hình tài khoản nhận tiền do ADMIN quản lý (T09); phía USER chỉ đọc bản ghi mới nhất.
 */

export function findCurrentPaymentSetting(): Promise<PaymentSetting | null> {
  return prisma.paymentSetting.findFirst({ orderBy: { updatedAt: "desc" } });
}
