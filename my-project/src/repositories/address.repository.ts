import type { Address } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `addresses` (T05.3 — UC12).
 * Mọi thao tác ghi đều ràng buộc theo `userId` để không thao tác được địa chỉ của người khác.
 */

/** Dữ liệu ghi cho địa chỉ (không bao gồm `userId`/`id` — lấy từ JWT và tự sinh). */
export type AddressWriteData = {
  recipientName: string;
  phone: string;
  province: string;
  district: string | null;
  ward: string;
  detailAddress: string;
};

export function listAddressesByUser(userId: string): Promise<Address[]> {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

export function countAddressesByUser(userId: string): Promise<number> {
  return prisma.address.count({ where: { userId } });
}

export function findAddressById(id: string): Promise<Address | null> {
  return prisma.address.findUnique({ where: { id } });
}

/**
 * Tạo địa chỉ mới trong một giao dịch.
 * Khi `makeDefault = true`, bỏ cờ mặc định của toàn bộ địa chỉ cũ để đảm bảo đúng 1 địa chỉ mặc định.
 */
export function createAddressWithDefault(
  userId: string,
  data: AddressWriteData,
  makeDefault: boolean,
): Promise<Address> {
  return prisma.$transaction(async (tx) => {
    if (makeDefault) {
      await tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
    }
    return tx.address.create({ data: { ...data, userId, isDefault: makeDefault } });
  });
}

/**
 * Cập nhật địa chỉ trong một giao dịch.
 * Khi `makeDefault = true`, bỏ cờ mặc định của các địa chỉ khác trước khi đặt địa chỉ này làm mặc định.
 */
export function updateAddressWithDefault(
  userId: string,
  id: string,
  data: AddressWriteData,
  makeDefault: boolean,
): Promise<Address> {
  return prisma.$transaction(async (tx) => {
    if (makeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }
    return tx.address.update({ where: { id }, data: { ...data, isDefault: makeDefault } });
  });
}

/**
 * Xóa địa chỉ trong một giao dịch.
 * Nếu địa chỉ bị xóa là mặc định, tự đề cử địa chỉ mới nhất còn lại làm mặc định.
 */
export function deleteAddressAndPromote(userId: string, id: string, wasDefault: boolean): Promise<void> {
  return prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id } });
    if (!wasDefault) return;
    const next = await tx.address.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (next) {
      await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
}
