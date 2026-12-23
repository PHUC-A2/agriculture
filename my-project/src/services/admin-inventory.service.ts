import { io } from "next/cache";
import { ServiceError } from "@/lib/service-error";
import type { InventoryChangeTypeCode, InventoryHistoryDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import {
  InventoryStockError,
  adjustInventoryTransaction,
  listInventoryHistoriesByProduct,
  type InventoryHistoryRecord,
} from "@/repositories/inventory.repository";
import { findProductById } from "@/repositories/product.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import type { InventoryAdjustInput } from "@/validators/inventory.schema";

/**
 * Service nghiệp vụ quản lý tồn kho (T08.4 — UC20).
 * - IMPORT/ADJUST luôn ghi `inventory_histories` trong cùng một giao dịch.
 * - Không cho phép tồn kho âm.
 */

function toInventoryHistoryDto(record: InventoryHistoryRecord): InventoryHistoryDto {
  return {
    id: record.id,
    changeType: record.changeType as InventoryChangeTypeCode,
    quantityBefore: record.quantityBefore,
    quantityChange: record.quantityChange,
    quantityAfter: record.quantityAfter,
    note: record.note,
    orderCode: record.order?.orderCode ?? null,
    changedByName: record.editor?.fullName ?? null,
    createdAt: record.createdAt.toISOString(),
  };
}

/** T08.4 — Lịch sử thay đổi tồn kho của một sản phẩm. */
export async function listProductInventoryHistories(
  productId: string,
  page: number,
  pageSize: number,
): Promise<Paginated<InventoryHistoryDto>> {
  await io();
  const product = await findProductById(productId);
  if (!product) {
    throw new ServiceError("Không tìm thấy sản phẩm.", 404);
  }

  const { items, total } = await listInventoryHistoriesByProduct(productId, page, pageSize);
  return {
    items: items.map(toInventoryHistoryDto),
    pagination: {
      page,
      pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

/** T08.4 — Nhập kho/điều chỉnh tồn kho và ghi lịch sử. */
export async function adjustProductInventory(
  adminId: string,
  productId: string,
  input: InventoryAdjustInput,
): Promise<{ productId: string; stockQuantity: number }> {
  await io();
  const product = await findProductById(productId);
  if (!product) {
    throw new ServiceError("Không tìm thấy sản phẩm.", 404);
  }

  try {
    await adjustInventoryTransaction({
      productId,
      changeType: input.changeType,
      quantityChange: input.quantity,
      note: input.note ?? null,
      changedBy: adminId,
    });
  } catch (error) {
    if (error instanceof InventoryStockError) {
      throw new ServiceError(error.message, 409);
    }
    throw error;
  }

  const updated = await findProductById(productId);
  await createSystemLog({
    userId: adminId,
    action: input.changeType === "IMPORT" ? "IMPORT_STOCK" : "ADJUST_STOCK",
    entityType: "product",
    entityId: productId,
    description: `${input.changeType === "IMPORT" ? "Nhập" : "Điều chỉnh"} tồn kho "${product.name}" ${input.quantity > 0 ? "+" : ""}${input.quantity}.`,
  });

  return { productId, stockQuantity: updated?.stockQuantity ?? product.stockQuantity };
}
