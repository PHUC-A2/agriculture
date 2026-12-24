import type { Prisma, User } from "@/generated/prisma/client";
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

/** Danh sách khách hàng cho quản trị kèm số đơn đã phát sinh (T09.3). */
const CUSTOMER_LIST_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  avatarUrl: true,
  status: true,
  emailVerifiedAt: true,
  createdAt: true,
  lastLoginAt: true,
  _count: { select: { orders: true } },
} satisfies Prisma.UserSelect;

export type CustomerListRecord = Prisma.UserGetPayload<{ select: typeof CUSTOMER_LIST_SELECT }>;

export type ListCustomersParams = {
  keyword?: string;
  status?: User["status"];
  page: number;
  pageSize: number;
};

/**
 * T09.3 — Danh sách khách hàng (chỉ role USER) tìm theo tên/email/SĐT, phân trang.
 * Tuyệt đối không trả về `passwordHash`/token.
 */
export async function listCustomersAdmin(
  params: ListCustomersParams,
): Promise<{ items: CustomerListRecord[]; total: number }> {
  const where: Prisma.UserWhereInput = {
    role: "USER",
    ...(params.status ? { status: params.status } : {}),
    ...(params.keyword
      ? {
          OR: [
            { fullName: { contains: params.keyword } },
            { email: { contains: params.keyword } },
            { phone: { contains: params.keyword } },
          ],
        }
      : {}),
  };
  const skip = (params.page - 1) * params.pageSize;

  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: params.pageSize,
      select: CUSTOMER_LIST_SELECT,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, total };
}

/** T09.3 — Đổi trạng thái tài khoản khách hàng (`ACTIVE`/`LOCKED`). */
export function updateUserStatus(id: string, status: User["status"]): Promise<User> {
  return prisma.user.update({ where: { id }, data: { status } });
}

export type UpdateCustomerAccountData = {
  fullName: string;
  email: string;
  /** `undefined` ⇒ giữ nguyên; `null` ⇒ xóa số điện thoại. */
  phone?: string | null;
  /** `true` khi email thay đổi ⇒ buộc xác minh lại (`email_verified_at = null`). */
  resetEmailVerification?: boolean;
};

/**
 * T09.3 — ADMIN cập nhật hồ sơ khách hàng.
 * KHÔNG bao giờ đụng tới `role` và `passwordHash`.
 */
export function updateCustomerAccount(
  id: string,
  data: UpdateCustomerAccountData,
): Promise<User> {
  return prisma.user.update({
    where: { id },
    data: {
      fullName: data.fullName,
      email: data.email,
      phone: data.phone ?? null,
      ...(data.resetEmailVerification ? { emailVerifiedAt: null } : {}),
    },
  });
}

/**
 * T09.3 — Xóa cứng tài khoản khách hàng cùng dữ liệu phụ thuộc trong một giao dịch.
 *
 * Phải xóa trước các bảng có khóa ngoại `ON DELETE RESTRICT`: dòng giỏ hàng, giỏ hàng,
 * địa chỉ, phiên đăng nhập và token xác minh/khôi phục mật khẩu — nếu không MySQL sẽ
 * từ chối xóa `users`. Chỉ được gọi khi khách hàng chưa phát sinh đơn hàng
 * (Service kiểm tra và chặn trước).
 */
export async function deleteCustomerAccount(id: string): Promise<void> {
  await prisma.$transaction([
    prisma.cartItem.deleteMany({ where: { cart: { userId: id } } }),
    prisma.cart.deleteMany({ where: { userId: id } }),
    prisma.address.deleteMany({ where: { userId: id } }),
    prisma.userSession.deleteMany({ where: { userId: id } }),
    prisma.emailVerificationToken.deleteMany({ where: { userId: id } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
  ]);
}
