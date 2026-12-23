import type { Address } from "@/generated/prisma/client";
import { ServiceError } from "@/lib/service-error";
import type { AddressDto } from "@/models/address.model";
import {
  countAddressesByUser,
  createAddressWithDefault,
  deleteAddressAndPromote,
  findAddressById,
  listAddressesByUser,
  updateAddressWithDefault,
  type AddressWriteData,
} from "@/repositories/address.repository";
import type { AddressInput } from "@/validators/address.schema";

/**
 * Service nghiệp vụ sổ địa chỉ giao hàng (T05.3 — UC12).
 * Chủ sở hữu luôn lấy từ JWT (`userId`); không nhận `userId` từ Frontend.
 * Bảo đảm mỗi người dùng chỉ có đúng 1 địa chỉ mặc định (thao tác trong transaction tại Repository).
 */

function toAddressDto(address: Address): AddressDto {
  const parts = [address.detailAddress, address.ward, address.district, address.province].filter(
    (part): part is string => Boolean(part && part.trim().length > 0),
  );
  return {
    id: address.id,
    recipientName: address.recipientName,
    phone: address.phone,
    province: address.province,
    district: address.district,
    ward: address.ward,
    detailAddress: address.detailAddress,
    isDefault: address.isDefault,
    fullAddress: parts.join(", "),
  };
}

function toWriteData(input: AddressInput): AddressWriteData {
  return {
    recipientName: input.recipientName,
    phone: input.phone,
    province: input.province,
    district: input.district ?? null,
    ward: input.ward,
    detailAddress: input.detailAddress,
  };
}

/** Lấy toàn bộ địa chỉ của người dùng hiện tại (mặc định lên đầu). */
export async function listAddresses(userId: string): Promise<AddressDto[]> {
  const rows = await listAddressesByUser(userId);
  return rows.map(toAddressDto);
}

/** Tạo địa chỉ mới; địa chỉ đầu tiên tự động là mặc định. */
export async function createAddress(userId: string, input: AddressInput): Promise<AddressDto> {
  const existingCount = await countAddressesByUser(userId);
  const makeDefault = input.isDefault || existingCount === 0;
  const created = await createAddressWithDefault(userId, toWriteData(input), makeDefault);
  return toAddressDto(created);
}

/** Cập nhật địa chỉ (chỉ địa chỉ của chính mình) và có thể đặt làm mặc định. */
export async function updateAddress(
  userId: string,
  addressId: string,
  input: AddressInput,
): Promise<AddressDto> {
  const existing = await findAddressById(addressId);
  if (!existing || existing.userId !== userId) {
    throw new ServiceError("Không tìm thấy địa chỉ.", 404);
  }

  // Giữ nguyên trạng thái mặc định cũ nếu người dùng không đặt lại.
  const makeDefault = input.isDefault || existing.isDefault;
  const updated = await updateAddressWithDefault(userId, addressId, toWriteData(input), makeDefault);
  return toAddressDto(updated);
}

/** Xóa địa chỉ (chỉ địa chỉ của chính mình). */
export async function deleteAddress(userId: string, addressId: string): Promise<{ id: string }> {
  const existing = await findAddressById(addressId);
  if (!existing || existing.userId !== userId) {
    throw new ServiceError("Không tìm thấy địa chỉ.", 404);
  }
  await deleteAddressAndPromote(userId, addressId, existing.isDefault);
  return { id: addressId };
}
