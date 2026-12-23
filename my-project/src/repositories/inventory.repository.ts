import type { InventoryChangeType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `inventory_histories` và điều chỉnh tồn kho (T08.4 — UC20).
 * Mọi thay đổi tồn kho đều nằm trong một Prisma Transaction để đảm bảo toàn vẹn dữ liệu.
 */

const INVENTORY_HISTORY_INCLUDE = {
  order: { select: { orderCode: true } },
  editor: { select: { fullName: true } },
} satisfies Prisma.InventoryHistoryInclude;

export type InventoryHistoryRecord = Prisma.InventoryHistoryGetPayload<{
  include: typeof INVENTORY_HISTORY_INCLUDE;
}>;

/** Lỗi nghiệp vụ khi thao tác tồn kho không hợp lệ (dùng để rollback giao dịch). */
export class InventoryStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InventoryStockError";
  }
}

export async function listInventoryHistoriesByProduct(
  productId: string,
  page: number,
  pageSize: number,
): Promise<{ items: InventoryHistoryRecord[]; total: number }> {
  const where = { productId };
  const skip = (page - 1) * pageSize;

  const [items, total] = await prisma.$transaction([
    prisma.inventoryHistory.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: INVENTORY_HISTORY_INCLUDE,
    }),
    prisma.inventoryHistory.count({ where }),
  ]);

  return { items, total };
}

export type AdjustInventoryData = {
  productId: string;
  changeType: InventoryChangeType;
  /** Chênh lệch tồn kho (dương = tăng, âm = giảm). */
  quantityChange: number;
  note: string | null;
  changedBy: string;
};

/**
 * Cập nhật tồn kho và ghi lịch sử trong cùng một giao dịch.
 * Chặn tồn kho âm bằng cách kiểm tra `quantityAfter` trước khi ghi.
 */
export async function adjustInventoryTransaction(data: AdjustInventoryData): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: data.productId },
      select: { stockQuantity: true },
    });
    if (!product) {
      throw new InventoryStockError("Không tìm thấy sản phẩm.");
    }

    const quantityBefore = product.stockQuantity;
    const quantityAfter = quantityBefore + data.quantityChange;
    if (quantityAfter < 0) {
      throw new InventoryStockError(
        `Tồn kho không thể âm. Số lượng hiện tại là ${quantityBefore}.`,
      );
    }

    await tx.product.update({
      where: { id: data.productId },
      data: { stockQuantity: quantityAfter },
    });

    await tx.inventoryHistory.create({
      data: {
        productId: data.productId,
        changeType: data.changeType,
        quantityBefore,
        quantityChange: data.quantityChange,
        quantityAfter,
        note: data.note,
        changedBy: data.changedBy,
      },
    });
  });
}
