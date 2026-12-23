import type { User } from "@/generated/prisma/client";
import type { UserRoleValue } from "@/constants/roles";
import type { UserStatusCode } from "@/constants/statuses";

/**
 * DTO nghiệp vụ cho nhóm Xác thực & Tài khoản (T03).
 * Chỉ chứa dữ liệu được phép trả ra ngoài — tuyệt đối không lộ `passwordHash`.
 */

export type AuthUserDto = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRoleValue;
  status: UserStatusCode;
  emailVerified: boolean;
  createdAt: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

/** Ngữ cảnh phiên làm việc lấy từ request (User-Agent, IP). */
export type SessionContext = {
  userAgent?: string;
  ipAddress?: string;
};

export type RegisterResult = {
  user: AuthUserDto;
  verificationEmailSent: boolean;
  /** Chỉ trả về ngoài môi trường production để phục vụ kiểm thử/lập trình. */
  verificationToken?: string;
};

export type LoginResult = {
  user: AuthUserDto;
  tokens: AuthTokens;
  /** Điều hướng theo vai trò: ADMIN → /admin/dashboard, USER → /. */
  redirectTo: string;
};

/** Chuyển bản ghi `User` thành DTO an toàn (không bao giờ lộ `passwordHash`). */
export function toAuthUserDto(user: User): AuthUserDto {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role as UserRoleValue,
    status: user.status as UserStatusCode,
    emailVerified: user.emailVerifiedAt !== null,
    createdAt: user.createdAt.toISOString(),
  };
}
