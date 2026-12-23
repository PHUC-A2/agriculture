import { z } from "zod";
import { paginationQuerySchema } from "@/validators/catalog.schema";

/**
 * Schema validate cho quản lý tồn kho (T08.4 — UC20).
 * - IMPORT: nhập thêm hàng vào kho (số lượng > 0).
 * - ADJUST: điều chỉnh kiểm kê (số lượng chênh lệch, có thể âm nhưng khác 0).
 * Mọi thay đổi đều ghi `inventory_histories` và không cho tồn kho âm.
 */

function emptyToUndefined(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

function toNumber(value: unknown): unknown {
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return value;
}

export const INVENTORY_CHANGE_VALUES = ["IMPORT", "ADJUST"] as const;

export const inventoryAdjustSchema = z
  .object({
    changeType: z.enum(INVENTORY_CHANGE_VALUES, {
      error: "Loại thay đổi tồn kho không hợp lệ.",
    }),
    quantity: z.preprocess(
      toNumber,
      z
        .number({ error: "Số lượng không hợp lệ." })
        .int("Số lượng phải là số nguyên.")
        .max(1_000_000, "Số lượng quá lớn."),
    ),
    note: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(500, "Ghi chú không được vượt quá 500 ký tự.").optional(),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.changeType === "IMPORT" && data.quantity <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["quantity"],
        message: "Số lượng nhập kho phải lớn hơn 0.",
      });
    }
    if (data.changeType === "ADJUST" && data.quantity === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["quantity"],
        message: "Số lượng điều chỉnh phải khác 0.",
      });
    }
  });

export type InventoryAdjustInput = z.infer<typeof inventoryAdjustSchema>;

/** GET /api/admin/products/[id]/inventory — lịch sử thay đổi tồn kho + phân trang. */
export const inventoryHistoryQuerySchema = paginationQuerySchema;
