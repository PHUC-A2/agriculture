import type { SystemLog } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: ghi nhật ký hệ thống (`system_logs`) cho các sự kiện quan trọng
 * (đặc biệt là sự kiện xác thực của quản trị viên — T03.4).
 */

export type CreateSystemLogData = {
  userId?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  description?: string | null;
  ipAddress?: string | null;
};

export function createSystemLog(data: CreateSystemLogData): Promise<SystemLog> {
  return prisma.systemLog.create({
    data: {
      userId: data.userId ?? null,
      action: data.action,
      entityType: data.entityType ?? null,
      entityId: data.entityId ?? null,
      description: data.description ?? null,
      ipAddress: data.ipAddress ?? null,
    },
  });
}
