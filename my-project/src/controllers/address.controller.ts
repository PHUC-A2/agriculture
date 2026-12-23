import type { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { created, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, validate } from "@/lib/validation";
import {
  createAddress,
  deleteAddress,
  listAddresses,
  updateAddress,
} from "@/services/address.service";
import { addressIdParamSchema, addressSchema } from "@/validators/address.schema";

/**
 * Tầng Controller cho sổ địa chỉ giao hàng (T05.3 — UC12).
 * Chủ sở hữu luôn lấy từ JWT (`requireAuth`); không nhận `userId` từ Frontend.
 */

async function readAndValidate<T>(request: Request, schema: ZodType<T>, message: string): Promise<T> {
  const body = await readJsonBody(request);
  const result = validate(schema, body);
  if (!result.success) {
    throw new ServiceError(message, 422, result.fields);
  }
  return result.data;
}

function readAddressId(addressId: string): string {
  const result = validate(addressIdParamSchema, { id: addressId });
  if (!result.success) {
    throw new ServiceError("Mã địa chỉ không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

/** GET /api/account/addresses — danh sách địa chỉ của người dùng. */
export async function listAddressesController(): Promise<NextResponse> {
  const user = await requireAuth();
  return ok({ addresses: await listAddresses(user.id) });
}

/** POST /api/account/addresses — thêm địa chỉ mới. */
export async function createAddressController(request: Request): Promise<NextResponse> {
  const user = await requireAuth();
  const input = await readAndValidate(request, addressSchema, "Dữ liệu địa chỉ không hợp lệ.");
  return created(await createAddress(user.id, input));
}

/** PATCH /api/account/addresses/[id] — cập nhật/đặt mặc định. */
export async function updateAddressController(
  request: Request,
  addressId: string,
): Promise<NextResponse> {
  const user = await requireAuth();
  const id = readAddressId(addressId);
  const input = await readAndValidate(request, addressSchema, "Dữ liệu địa chỉ không hợp lệ.");
  return ok(await updateAddress(user.id, id, input));
}

/** DELETE /api/account/addresses/[id] — xóa địa chỉ. */
export async function deleteAddressController(addressId: string): Promise<NextResponse> {
  const user = await requireAuth();
  return ok(await deleteAddress(user.id, readAddressId(addressId)));
}
