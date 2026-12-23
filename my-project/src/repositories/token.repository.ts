import type { EmailVerificationToken, PasswordResetToken } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `email_verification_tokens` và `password_reset_tokens`.
 * Database chỉ lưu `tokenHash` (SHA-256), không lưu token gốc.
 */

// ---------------------------------------------------------------------------
// Email verification
// ---------------------------------------------------------------------------

export type CreateEmailVerificationTokenData = {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};

export function createEmailVerificationToken(
  data: CreateEmailVerificationTokenData,
): Promise<EmailVerificationToken> {
  return prisma.emailVerificationToken.create({ data });
}

export function findEmailVerificationTokenByHash(hash: string): Promise<EmailVerificationToken | null> {
  return prisma.emailVerificationToken.findUnique({ where: { tokenHash: hash } });
}

export function markEmailVerificationTokenUsed(id: string, at: Date): Promise<EmailVerificationToken> {
  return prisma.emailVerificationToken.update({ where: { id }, data: { usedAt: at } });
}

/** Vô hiệu hóa toàn bộ token xác minh email còn hiệu lực của người dùng (mỗi lúc chỉ 1 token dùng được). */
export function invalidateUnusedEmailVerificationTokens(userId: string, at: Date): Promise<number> {
  return prisma.emailVerificationToken
    .updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: at },
    })
    .then((result) => result.count);
}

export function findLatestEmailVerificationToken(userId: string): Promise<EmailVerificationToken | null> {
  return prisma.emailVerificationToken.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

/** Đếm số token xác minh email đã tạo từ một thời điểm (phục vụ giới hạn gửi lại). */
export function countEmailVerificationTokensSince(userId: string, since: Date): Promise<number> {
  return prisma.emailVerificationToken.count({ where: { userId, createdAt: { gte: since } } });
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

export type CreatePasswordResetTokenData = {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};

export function createPasswordResetToken(data: CreatePasswordResetTokenData): Promise<PasswordResetToken> {
  return prisma.passwordResetToken.create({ data });
}

export function findPasswordResetTokenByHash(hash: string): Promise<PasswordResetToken | null> {
  return prisma.passwordResetToken.findUnique({ where: { tokenHash: hash } });
}

export function markPasswordResetTokenUsed(id: string, at: Date): Promise<PasswordResetToken> {
  return prisma.passwordResetToken.update({ where: { id }, data: { usedAt: at } });
}

export function invalidateUnusedPasswordResetTokens(userId: string, at: Date): Promise<number> {
  return prisma.passwordResetToken
    .updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: at },
    })
    .then((result) => result.count);
}

export function findLatestPasswordResetToken(userId: string): Promise<PasswordResetToken | null> {
  return prisma.passwordResetToken.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

/** Đếm số token đặt lại mật khẩu đã tạo từ một thời điểm (phục vụ giới hạn gửi lại). */
export function countPasswordResetTokensSince(userId: string, since: Date): Promise<number> {
  return prisma.passwordResetToken.count({ where: { userId, createdAt: { gte: since } } });
}
