import type { NextResponse } from "next/server";
import { created, ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, searchParamsToObject, validate } from "@/lib/validation";
import {
  adjustProductInventory,
  listProductInventoryHistories,
} from "@/services/admin-inventory.service";
import { inventoryAdjustSchema, inventoryHistoryQuerySchema } from "@/validators/inventory.schema";
import { productIdParamSchema } from "@/validators/product.schema";

/**
 * Tầng Controller cho quản lý tồn kho (T08.4 — UC20).
 */

function readProductId(id: string): string {
  const result = validate(productIdParamSchema, { id });
  if (!result.success) {
    throw new ServiceError("Mã sản phẩm không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

/** GET /api/admin/products/[id]/inventory — lịch sử thay đổi tồn kho. */
export async function listProductInventoryController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  await requireAdmin();
  const id = readProductId(rawId);
  const result = validate(inventoryHistoryQuerySchema, searchParamsToObject(new URL(request.url).searchParams));
  if (!result.success) {
    throw new ServiceError("Tham số phân trang không hợp lệ.", 422, result.fields);
  }
  return ok(await listProductInventoryHistories(id, result.data.page, result.data.pageSize));
}

/** POST /api/admin/products/[id]/inventory — nhập kho/điều chỉnh tồn kho. */
export async function adjustProductInventoryController(
  request: Request,
  rawId: string,
): Promise<NextResponse> {
  const admin = await requireAdmin();
  const id = readProductId(rawId);
  const result = validate(inventoryAdjustSchema, await readJsonBody(request));
  if (!result.success) {
    throw new ServiceError("Thông tin tồn kho không hợp lệ.", 422, result.fields);
  }
  return created(await adjustProductInventory(admin.id, id, result.data));
}
