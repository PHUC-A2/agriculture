import type { User } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `users`.
 * Chỉ chứa câu truy vấn dữ liệu, không chứa nghiệp vụ.
 */

export function findUserById(id: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { id } });
}

export function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email } });
}

export function findUserByPhone(phone: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { phone } });
}

export function existsUserByEmail(email: string): Promise<boolean> {
  return prisma.user
    .findUnique({ where: { email }, select: { id: true } })
    .then((record) => record !== null);
}

export function existsUserByPhone(phone: string): Promise<boolean> {
  return prisma.user
    .findUnique({ where: { phone }, select: { id: true } })
    .then((record) => record !== null);
}

export type CreateUserData = {
  fullName: string;
  email: string;
  phone?: string | null;
  passwordHash: string;
  role: User["role"];
  status?: User["status"];
  emailVerifiedAt?: Date | null;
};

export function createUser(data: CreateUserData): Promise<User> {
  return prisma.user.create({
    data: {
      fullName: data.fullName,
      email: data.email,
      phone: data.phone ?? null,
      passwordHash: data.passwordHash,
      role: data.role,
      status: data.status ?? "ACTIVE",
      emailVerifiedAt: data.emailVerifiedAt ?? null,
    },
  });
}

export function updateUserLastLogin(id: string, at: Date): Promise<User> {
  return prisma.user.update({ where: { id }, data: { lastLoginAt: at } });
}

export function markUserEmailVerified(id: string, at: Date): Promise<User> {
  return prisma.user.update({ where: { id }, data: { emailVerifiedAt: at } });
}

export function updateUserPassword(id: string, passwordHash: string): Promise<User> {
  return prisma.user.update({ where: { id }, data: { passwordHash } });
}

export type UpdateUserProfileData = {
  fullName: string;
  /** `undefined` ⇒ giữ nguyên; `null` ⇒ xóa số điện thoại. */
  phone?: string | null;
  /** `undefined` ⇒ giữ nguyên; `null` ⇒ xóa ảnh đại diện. */
  avatarUrl?: string | null;
};

/**
 * Cập nhật hồ sơ cá nhân (T07.2): chỉ họ tên, SĐT và ảnh đại diện.
 * Email và vai trò KHÔNG bao giờ được truyền vào đây.
 */
export function updateUserProfile(id: string, data: UpdateUserProfileData): Promise<User> {
  return prisma.user.update({
    where: { id },
    data: {
      fullName: data.fullName,
      ...(data.phone === undefined ? {} : { phone: data.phone }),
      ...(data.avatarUrl === undefined ? {} : { avatarUrl: data.avatarUrl }),
    },
  });
}
