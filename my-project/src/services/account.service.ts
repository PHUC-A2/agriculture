import { io } from "next/cache";
import { ServiceError } from "@/lib/service-error";
import { deleteStoredImage, saveImage } from "@/lib/image-storage";
import { ORDER_STATUS_LABELS, type OrderStatusCode } from "@/constants/statuses";
import { toAuthUserDto, type AuthUserDto } from "@/models/auth.model";
import type { AccountOverviewDto, SessionDto } from "@/models/account.model";
import { countOrdersByStatusForUser } from "@/repositories/order.repository";
import { listActiveSessionsByUser } from "@/repositories/session.repository";
import {
  findUserById,
  findUserByPhone,
  updateUserProfile,
} from "@/repositories/user.repository";
import { listOrders } from "@/services/order.service";
import {
  AVATAR_ALLOWED_TYPES,
  AVATAR_MAX_BYTES,
  type UpdateProfileInput,
} from "@/validators/account.schema";

/**
 * Service nghiệp vụ khu vực tài khoản USER (T07 — UC16, UC17).
 * Hồ sơ cá nhân (họ tên, SĐT, ảnh đại diện), danh sách phiên thiết bị và tổng quan tài khoản.
 * Email và vai trò tuyệt đối không được phép thay đổi qua các hàm này.
 */

/** Số đơn gần đây hiển thị trên trang tổng quan tài khoản (T07.1). */
const RECENT_ORDER_LIMIT = 5;

/** Thư mục lưu ảnh đại diện trong `public/uploads`. */
const AVATAR_IMAGE_FOLDER = "avatars";

/** Tệp ảnh đại diện người dùng tải lên (đã đọc thành Buffer ở tầng Controller). */
export type AvatarUploadInput = {
  buffer: Buffer;
  mimeType: string;
  size: number;
};

/** Kiểm tra định dạng/dung lượng ảnh đại diện trước khi ghi xuống đĩa. */
function assertValidAvatar(file: AvatarUploadInput): void {
  if (!(AVATAR_ALLOWED_TYPES as readonly string[]).includes(file.mimeType)) {
    throw new ServiceError("Ảnh đại diện phải có định dạng PNG, JPG, WEBP hoặc GIF.", 422, [
      { field: "avatar", message: "Ảnh đại diện phải có định dạng PNG, JPG, WEBP hoặc GIF." },
    ]);
  }
  if (file.size > AVATAR_MAX_BYTES) {
    throw new ServiceError("Ảnh đại diện không được vượt quá 2MB.", 422, [
      { field: "avatar", message: "Ảnh đại diện không được vượt quá 2MB." },
    ]);
  }
}

/** T07.2 — Cập nhật hồ sơ cá nhân; tùy chọn tải ảnh đại diện mới và xóa tệp ảnh cũ trên đĩa. */
export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
  avatar?: AvatarUploadInput,
): Promise<AuthUserDto> {
  await io();
  const user = await findUserById(userId);
  if (!user) {
    throw new ServiceError("Không tìm thấy tài khoản.", 404);
  }
  if (user.status !== "ACTIVE") {
    throw new ServiceError("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.", 403);
  }

  // SĐT không được trùng với tài khoản khác.
  if (input.phone && input.phone !== user.phone) {
    const existing = await findUserByPhone(input.phone);
    if (existing && existing.id !== userId) {
      throw new ServiceError("Số điện thoại này đã được sử dụng.", 409, [
        { field: "phone", message: "Số điện thoại này đã được sử dụng." },
      ]);
    }
  }

  let avatarUrl: string | null | undefined;
  if (avatar) {
    assertValidAvatar(avatar);
    avatarUrl = await saveImage({ buffer: avatar.buffer, mimeType: avatar.mimeType }, AVATAR_IMAGE_FOLDER);
  } else {
    // Không gửi `avatarUrl` ⇒ giữ nguyên; chuỗi rỗng ⇒ xóa ảnh.
    avatarUrl =
      input.avatarUrl === undefined ? undefined : input.avatarUrl === "" ? null : input.avatarUrl;
  }

  const updated = await updateUserProfile(userId, {
    fullName: input.fullName,
    phone: input.phone ?? null,
    avatarUrl,
  });

  // Ảnh cũ không còn được dùng (bị thay thế hoặc bị xóa) ⇒ xóa tệp vật lý để tránh rác trên SSD.
  if (user.avatarUrl && user.avatarUrl !== updated.avatarUrl) {
    await deleteStoredImage(user.avatarUrl);
  }

  return toAuthUserDto(updated);
}

/** T07.3 — Danh sách phiên thiết bị đang hoạt động (không lộ token/hash). */
export async function listAccountSessions(
  userId: string,
  currentSessionId?: string,
): Promise<SessionDto[]> {
  await io();
  const sessions = await listActiveSessionsByUser(userId);
  return sessions.map((session) => ({
    id: session.id,
    userAgent: session.userAgent,
    ipAddress: session.ipAddress,
    createdAt: session.createdAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
    isCurrent: session.id === currentSessionId,
  }));
}

/** T07.1 — Tổng quan tài khoản: hồ sơ + số đơn theo trạng thái + đơn gần đây. */
export async function getAccountOverview(userId: string): Promise<AccountOverviewDto> {
  await io();
  const user = await findUserById(userId);
  if (!user) {
    throw new ServiceError("Không tìm thấy tài khoản.", 404);
  }

  const [statusCounts, recentOrders] = await Promise.all([
    countOrdersByStatusForUser(userId),
    listOrders(userId, { page: 1, pageSize: RECENT_ORDER_LIMIT, status: undefined }),
  ]);

  const byStatus = {} as Record<OrderStatusCode, number>;
  for (const code of Object.keys(ORDER_STATUS_LABELS) as OrderStatusCode[]) {
    byStatus[code] = statusCounts.get(code) ?? 0;
  }
  const total = Array.from(statusCounts.values()).reduce((sum, count) => sum + count, 0);

  return {
    user: toAuthUserDto(user),
    orderStats: { total, byStatus },
    recentOrders: recentOrders.items,
  };
}
