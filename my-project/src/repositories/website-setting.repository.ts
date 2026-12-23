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
