import type { WebsiteSetting } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `website_settings` (nội dung giới thiệu/liên hệ/footer).
 */

export function listWebsiteSettings(): Promise<WebsiteSetting[]> {
  return prisma.websiteSetting.findMany();
}

export function findWebsiteSettingByKey(settingKey: string): Promise<WebsiteSetting | null> {
  return prisma.websiteSetting.findUnique({ where: { settingKey } });
}

/**
 * T10.2 — Ghi (thêm mới/cập nhật) một cấu hình website theo khóa và ghi nhận `updated_by`.
 */
export function upsertWebsiteSetting(
  settingKey: string,
  settingValue: string | null,
  updatedBy: string,
): Promise<WebsiteSetting> {
  return prisma.websiteSetting.upsert({
    where: { settingKey },
    create: { settingKey, settingValue, updatedBy },
    update: { settingValue, updatedBy },
  });
}
