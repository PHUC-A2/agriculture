import { io } from "next/cache";
import { ORDER_STATUS_LABELS, type OrderStatusCode } from "@/constants/statuses";
import { ServiceError } from "@/lib/service-error";
import type { AdminCustomerDetailDto, AdminCustomerListItemDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import {
  countOrdersByStatusForUser,
  listOrdersByUser,
  sumPaidAmountForUser,
} from "@/repositories/order.repository";
import { revokeAllSessionsForUser } from "@/repositories/session.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import {
  findUserById,
  listCustomersAdmin,
  updateUserStatus,
  type CustomerListRecord,
} from "@/repositories/user.repository";
import { toOrderSummaryDto } from "@/services/order.service";
import type {
  AdminCustomerListQueryInput,
  CustomerStatusUpdateInput,
} from "@/validators/admin-order.schema";

/**
 * Service nghiệp vụ quản lý khách hàng (T09.3 — UC23).
 *
 * Quy tắc:
 * - Chỉ quản lý tài khoản `role = USER`; không sửa/khóa ADMIN, không đổi role.
 * - Khóa tài khoản → thu hồi phiên (BR-16) + ghi `system_logs`; không xóa cứng dữ liệu.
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
