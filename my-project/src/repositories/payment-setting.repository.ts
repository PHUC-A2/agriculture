import type { PaymentSetting } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `payment_settings` (T06.1 — UC13).
 * Bảng cấu hình tài khoản nhận tiền do ADMIN quản lý (T09); phía USER chỉ đọc bản ghi mới nhất.
 */

export function findCurrentPaymentSetting(): Promise<PaymentSetting | null> {
  return prisma.paymentSetting.findFirst({ orderBy: { updatedAt: "desc" } });
}

export type SavePaymentSettingData = {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferPrefix: string;
  qrEnabled: boolean;
  updatedBy: string;
};

/**
 * T10.3 — Lưu cấu hình thanh toán, đảm bảo **chỉ một cấu hình hiện hành**:
 * nếu đã có bản ghi thì cập nhật bản ghi hiện tại, ngược lại tạo mới.
 */
export async function saveCurrentPaymentSetting(data: SavePaymentSettingData): Promise<PaymentSetting> {
  const current = await prisma.paymentSetting.findFirst({ orderBy: { updatedAt: "desc" } });
  if (current) {
    return prisma.paymentSetting.update({ where: { id: current.id }, data });
  }
  return prisma.paymentSetting.create({ data });
}
