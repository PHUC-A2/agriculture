import { io } from "next/cache";
import { ORDER_STATUS_LABELS, type OrderStatusCode } from "@/constants/statuses";
import { ServiceError } from "@/lib/service-error";
import type { AdminCustomerDetailDto, AdminCustomerListItemDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import {
  countOrdersForUser,
  countOrdersByStatusForUser,
  listOrdersByUser,
  sumPaidAmountForUser,
} from "@/repositories/order.repository";
import { revokeAllSessionsForUser } from "@/repositories/session.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import {
  deleteCustomerAccount,
  findUserByEmail,
  findUserById,
  findUserByPhone,
  listCustomersAdmin,
  updateCustomerAccount,
  updateUserStatus,
  type CustomerListRecord,
} from "@/repositories/user.repository";
import { toOrderSummaryDto } from "@/services/order.service";
import type {
  AdminCustomerListQueryInput,
  CustomerStatusUpdateInput,
  CustomerUpdateInput,
} from "@/validators/admin-order.schema";

/**
 * Service nghiệp vụ quản lý khách hàng (T09.3 — UC23).
 *
 * Quy tắc:
 * - Chỉ quản lý tài khoản `role = USER`; không sửa/khóa/xóa ADMIN, không đổi role.
 * - Sửa hồ sơ: chỉ họ tên, email, SĐT; đổi email ⇒ buộc xác minh lại.
 * - Khóa tài khoản → thu hồi phiên (BR-16) + ghi `system_logs`.
 * - Xóa cứng chỉ áp dụng cho khách hàng CHƯA phát sinh đơn hàng; khách đã có giao dịch
 *   bị chặn (409) theo checklist UC23 "không xóa cứng tài khoản đã có giao dịch".
 */

const RECENT_ORDER_LIMIT = 5;

function toCustomerListItemDto(user: CustomerListRecord): AdminCustomerListItemDto {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    status: user.status,
    emailVerified: user.emailVerifiedAt !== null,
    orderCount: user._count.orders,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

/** T09.3 — Danh sách khách hàng (chỉ USER) tìm theo tên/email/SĐT + phân trang. */
export async function listAdminCustomers(
  query: AdminCustomerListQueryInput,
): Promise<Paginated<AdminCustomerListItemDto>> {
  await io();
  const { items, total } = await listCustomersAdmin({
    keyword: query.keyword,
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });

  return {
    items: items.map(toCustomerListItemDto),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

/** T09.3 — Chi tiết khách hàng: hồ sơ + thống kê đơn (theo trạng thái, tổng chi) + đơn gần đây. */
export async function getAdminCustomerDetail(userId: string): Promise<AdminCustomerDetailDto> {
  await io();
  const user = await findUserById(userId);
  if (!user || user.role !== "USER") {
    throw new ServiceError("Không tìm thấy khách hàng.", 404);
  }

  const [statusCounts, totalSpent, recentOrders] = await Promise.all([
    countOrdersByStatusForUser(userId),
    sumPaidAmountForUser(userId),
    listOrdersByUser({ userId, page: 1, pageSize: RECENT_ORDER_LIMIT }),
  ]);

  const byStatus = {} as Record<OrderStatusCode, number>;
  for (const code of Object.keys(ORDER_STATUS_LABELS) as OrderStatusCode[]) {
    byStatus[code] = statusCounts.get(code) ?? 0;
  }
  const total = Array.from(statusCounts.values()).reduce((sum, count) => sum + count, 0);

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    status: user.status,
    emailVerified: user.emailVerifiedAt !== null,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    orderStats: { total, byStatus, totalSpent: Number(totalSpent) },
    recentOrders: recentOrders.items.map(toOrderSummaryDto),
  };
}

/** T09.3 — Khóa/mở khóa tài khoản khách hàng; khóa sẽ thu hồi mọi phiên (BR-16). */
export async function updateCustomerStatus(
  adminId: string,
  userId: string,
  input: CustomerStatusUpdateInput,
): Promise<{ id: string; status: "ACTIVE" | "LOCKED"; revokedSessions: number }> {
  await io();
  const user = await findUserById(userId);
  if (!user || user.role !== "USER") {
    throw new ServiceError("Chỉ có thể khóa/mở khóa tài khoản khách hàng.", 403);
  }

  await updateUserStatus(userId, input.status);

  let revokedSessions = 0;
  if (input.status === "LOCKED") {
    revokedSessions = await revokeAllSessionsForUser(userId);
  }

  await createSystemLog({
    userId: adminId,
    action: input.status === "LOCKED" ? "LOCK_CUSTOMER" : "UNLOCK_CUSTOMER",
    entityType: "user",
    entityId: userId,
    description:
      input.status === "LOCKED"
        ? `Khóa tài khoản khách hàng ${user.email}; đã thu hồi ${revokedSessions} phiên đăng nhập.`
        : `Mở khóa tài khoản khách hàng ${user.email}.`,
  });

  return { id: userId, status: input.status, revokedSessions };
}

/** T09.3 — ADMIN sửa hồ sơ khách hàng (họ tên, email, SĐT); đổi email ⇒ buộc xác minh lại. */
export async function updateAdminCustomer(
  adminId: string,
  userId: string,
  input: CustomerUpdateInput,
): Promise<AdminCustomerDetailDto> {
  await io();
  const user = await findUserById(userId);
  if (!user || user.role !== "USER") {
    throw new ServiceError("Chỉ có thể cập nhật tài khoản khách hàng.", 403);
  }

  const emailChanged = input.email !== user.email;
  if (emailChanged) {
    const duplicatedEmail = await findUserByEmail(input.email);
    if (duplicatedEmail && duplicatedEmail.id !== userId) {
      throw new ServiceError("Email đã được sử dụng bởi tài khoản khác.", 409, [
        { field: "email", message: "Email đã được sử dụng." },
      ]);
    }
  }

  const phone = input.phone ?? null;
  if (phone !== null && phone !== user.phone) {
    const duplicatedPhone = await findUserByPhone(phone);
    if (duplicatedPhone && duplicatedPhone.id !== userId) {
      throw new ServiceError("Số điện thoại đã được sử dụng bởi tài khoản khác.", 409, [
        { field: "phone", message: "Số điện thoại đã được sử dụng." },
      ]);
    }
  }

  await updateCustomerAccount(userId, {
    fullName: input.fullName,
    email: input.email,
    phone,
    resetEmailVerification: emailChanged,
  });

  await createSystemLog({
    userId: adminId,
    action: "UPDATE_CUSTOMER",
    entityType: "user",
    entityId: userId,
    description: emailChanged
      ? `Cập nhật khách hàng ${user.email} → ${input.email}; buộc xác minh lại email.`
      : `Cập nhật thông tin khách hàng ${input.email}.`,
  });

  return getAdminCustomerDetail(userId);
}

/**
 * T09.3 — Xóa cứng tài khoản khách hàng khỏi hệ thống.
 * Chặn khi khách đã có đơn hàng (giữ nguyên lịch sử giao dịch và doanh thu).
 */
export async function deleteAdminCustomer(
  adminId: string,
  userId: string,
): Promise<{ id: string }> {
  await io();
  const user = await findUserById(userId);
  if (!user || user.role !== "USER") {
    throw new ServiceError("Chỉ có thể xóa tài khoản khách hàng.", 403);
  }

  const orderCount = await countOrdersForUser(userId);
  if (orderCount > 0) {
    throw new ServiceError(
      `Không thể xóa khách hàng đã có ${orderCount} đơn hàng. Vui lòng khóa tài khoản thay vì xóa.`,
      409,
    );
  }

  await deleteCustomerAccount(userId);

  await createSystemLog({
    userId: adminId,
    action: "DELETE_CUSTOMER",
    entityType: "user",
    entityId: userId,
    description: `Xóa tài khoản khách hàng ${user.email} khỏi hệ thống.`,
  });

  return { id: userId };
}
