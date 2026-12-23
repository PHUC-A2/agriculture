/**
 * Vai trò người dùng — hệ thống chỉ có 2 vai trò: ADMIN (duy nhất, bootstrap từ .env) và USER.
 */
export const USER_ROLES = {
  ADMIN: "ADMIN",
  USER: "USER",
} as const;

export type UserRoleValue = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const PUBLIC_ADMIN_PATH = "/admin";

export const DEFAULT_ROLE_ON_REGISTER: UserRoleValue = USER_ROLES.USER;
