import type { UserSession } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `user_sessions` (phiên đăng nhập phục vụ refresh token rotation).
 */

export type CreateSessionData = {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  userAgent?: string | null;
  ipAddress?: string | null;
};

export function createSession(data: CreateSessionData): Promise<UserSession> {
  return prisma.userSession.create({
    data: {
      id: data.id,
      userId: data.userId,
      refreshTokenHash: data.refreshTokenHash,
      expiresAt: data.expiresAt,
      userAgent: data.userAgent ?? null,
      ipAddress: data.ipAddress ?? null,
    },
  });
}

export function findSessionById(id: string): Promise<UserSession | null> {
  return prisma.userSession.findUnique({ where: { id } });
}

export function findActiveSessionById(id: string): Promise<UserSession | null> {
  return prisma.userSession.findFirst({
    where: { id, revokedAt: null, expiresAt: { gt: new Date() } },
  });
}

/**
 * Liệt kê các phiên đang hoạt động (chưa thu hồi, chưa hết hạn) của một người dùng
 * để hiển thị danh sách thiết bị (T07.3). KHÔNG dùng `refreshTokenHash` ở tầng UI.
 */
export function listActiveSessionsByUser(userId: string): Promise<UserSession[]> {
  return prisma.userSession.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
}

export function revokeSession(id: string, at: Date = new Date()): Promise<number> {
  return prisma.userSession
    .updateMany({ where: { id, revokedAt: null }, data: { revokedAt: at } })
    .then((result) => result.count);
}

/** Thu hồi toàn bộ phiên đang hoạt động của một người dùng (có thể loại trừ phiên hiện tại). */
export function revokeAllSessionsForUser(
  userId: string,
  options: { exceptSessionId?: string; at?: Date } = {},
): Promise<number> {
  const at = options.at ?? new Date();
  return prisma.userSession
    .updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(options.exceptSessionId ? { NOT: { id: options.exceptSessionId } } : {}),
      },
      data: { revokedAt: at },
    })
    .then((result) => result.count);
}

/**
 * Cập nhật phiên theo điều kiện "giá trị hash cũ vẫn còn hiệu lực" (optimistic locking).
 * Dùng để phát hiện việc dùng lại Refresh Token cũ hoặc xử lý refresh đồng thời.
 * Trả về `true` nếu cập nhật thành công.
 */
export async function rotateSessionToken(
  id: string,
  data: { refreshTokenHash: string; expiresAt: Date; currentHash: string },
): Promise<boolean> {
  const result = await prisma.userSession.updateMany({
    where: { id, revokedAt: null, refreshTokenHash: data.currentHash },
    data: { refreshTokenHash: data.refreshTokenHash, expiresAt: data.expiresAt },
  });
  return result.count === 1;
}
