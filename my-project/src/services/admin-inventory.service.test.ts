import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Admin Inventory Service (T08.4 — UC20) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => {
  class InventoryStockError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "InventoryStockError";
    }
  }

  return {
    InventoryStockError,
    inventoryRepo: {
      InventoryStockError,
      adjustInventoryTransaction: vi.fn(),
      listInventoryHistoriesByProduct: vi.fn(),
    },
    productRepo: { findProductById: vi.fn() },
    systemLogRepo: { createSystemLog: vi.fn() },
  };
});

vi.mock("@/repositories/inventory.repository", () => m.inventoryRepo);
vi.mock("@/repositories/product.repository", () => m.productRepo);
vi.mock("@/repositories/system-log.repository", () => m.systemLogRepo);

import {
  adjustProductInventory,
  listProductInventoryHistories,
} from "@/services/admin-inventory.service";
import type { InventoryAdjustInput } from "@/validators/inventory.schema";

const ADMIN_ID = "admin-1";

function product(stockQuantity = 10) {
  return {
    id: "p-1",
    categoryId: "cat-1",
    name: "Gạo ST25",
    slug: "gao-st25",
    price: BigInt(120000),
    unit: "kg",
    stockQuantity,
    status: "ACTIVE",
  };
}

function history(overrides: Record<string, unknown> = {}) {
  return {
    id: "ih-1",
    productId: "p-1",
    changeType: "IMPORT",
    quantityBefore: 10,
    quantityChange: 5,
    quantityAfter: 15,
    note: "Nhập kho",
    changedBy: ADMIN_ID,
    orderId: null,
    createdAt: new Date("2026-01-02T00:00:00Z"),
    order: null,
    editor: { fullName: "Quản trị viên" },
    ...overrides,
  };
}

const IMPORT_INPUT: InventoryAdjustInput = { changeType: "IMPORT", quantity: 5 };

beforeEach(() => {
  vi.resetAllMocks();
  m.productRepo.findProductById.mockResolvedValue(product());
  m.inventoryRepo.listInventoryHistoriesByProduct.mockResolvedValue({ items: [], total: 0 });
});

describe("listProductInventoryHistories", () => {
  it("báo 404 khi sản phẩm không tồn tại", async () => {
    m.productRepo.findProductById.mockResolvedValue(null);

    await expect(listProductInventoryHistories("p-x", 1, 10)).rejects.toMatchObject({
      status: 404,
    });
  });

  it("trả lịch sử tồn kho kèm thông tin người thực hiện", async () => {
    m.inventoryRepo.listInventoryHistoriesByProduct.mockResolvedValue({
      items: [history()],
      total: 1,
    });

    const result = await listProductInventoryHistories("p-1", 1, 10);

    expect(result.items[0]).toMatchObject({
      changeType: "IMPORT",
      quantityBefore: 10,
      quantityAfter: 15,
      changedByName: "Quản trị viên",
    });
    expect(result.pagination).toEqual({ page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });
  });

  it("trả mã đơn khi thay đổi gắn với đơn hàng", async () => {
    m.inventoryRepo.listInventoryHistoriesByProduct.mockResolvedValue({
      items: [history({ changeType: "ORDER", order: { orderCode: "NS202612230001" } })],
      total: 1,
    });

    const result = await listProductInventoryHistories("p-1", 1, 10);

    expect(result.items[0].orderCode).toBe("NS202612230001");
  });
});

describe("adjustProductInventory", () => {
  it("báo 404 khi sản phẩm không tồn tại", async () => {
    m.productRepo.findProductById.mockResolvedValue(null);

    await expect(adjustProductInventory(ADMIN_ID, "p-x", IMPORT_INPUT)).rejects.toMatchObject({
      status: 404,
    });
    expect(m.inventoryRepo.adjustInventoryTransaction).not.toHaveBeenCalled();
  });

  it("chuyển lỗi tồn kho âm thành 409 với thông báo tiếng Việt", async () => {
    m.inventoryRepo.adjustInventoryTransaction.mockRejectedValue(
      new m.InventoryStockError("Tồn kho không thể âm. Số lượng hiện tại là 2."),
    );

    await expect(
      adjustProductInventory(ADMIN_ID, "p-1", { changeType: "ADJUST", quantity: -5 }),
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Tồn kho không thể âm") });
  });

  it("nhập kho thành công và trả tồn kho mới", async () => {
    m.productRepo.findProductById
      .mockResolvedValueOnce(product(10))
      .mockResolvedValueOnce(product(15));

    const result = await adjustProductInventory(ADMIN_ID, "p-1", IMPORT_INPUT);

    expect(m.inventoryRepo.adjustInventoryTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ productId: "p-1", changeType: "IMPORT", quantityChange: 5 }),
    );
    expect(result).toEqual({ productId: "p-1", stockQuantity: 15 });
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "IMPORT_STOCK" }),
    );
  });

  it("ghi nhật ký điều chỉnh khi thay đổi loại ADJUST", async () => {
    await adjustProductInventory(ADMIN_ID, "p-1", { changeType: "ADJUST", quantity: -3 });

    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "ADJUST_STOCK" }),
    );
  });
});
