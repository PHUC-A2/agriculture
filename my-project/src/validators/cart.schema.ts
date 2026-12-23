import { z } from "zod";

/**
 * Schema validate cho giỏ hàng (T05.1 / T05.2 — UC11).
 * Không tin tưởng giá tiền từ Frontend — chỉ nhận `productId` và `quantity`.
 */

const MAX_QUANTITY = 999;

const productIdSchema = z
  .string({ error: "Thiếu mã sản phẩm." })
  .trim()
  .min(1, "Thiếu mã sản phẩm.")
  .max(36, "Mã sản phẩm không hợp lệ.");

const quantitySchema = z.coerce
  .number({ error: "Số lượng phải là số." })
  .int("Số lượng phải là số nguyên.")
  .min(1, "Số lượng tối thiểu là 1.")
  .max(MAX_QUANTITY, `Số lượng tối đa là ${MAX_QUANTITY}.`);

/** POST /api/cart/items — thêm sản phẩm vào giỏ (cộng dồn nếu đã có). */
export const addCartItemSchema = z.object({
  productId: productIdSchema,
  quantity: quantitySchema.default(1),
});

/** PATCH /api/cart/items/[id] — cập nhật số lượng một dòng giỏ hàng. */
export const updateCartItemSchema = z.object({
  quantity: quantitySchema,
});

/** POST /api/cart/merge — hợp nhất giỏ Guest (localStorage) vào giỏ Database. */
export const mergeCartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: productIdSchema,
        quantity: quantitySchema,
      }),
    )
    .max(100, "Giỏ hàng vượt quá số dòng cho phép."),
});

/** Tham số đường dẫn `[id]` của dòng giỏ hàng. */
export const cartItemIdParamSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã dòng giỏ hàng.").max(36, "Mã dòng giỏ hàng không hợp lệ."),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
export type MergeCartInput = z.infer<typeof mergeCartSchema>;
