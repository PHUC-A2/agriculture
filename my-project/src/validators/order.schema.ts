import { z } from "zod";
import { paginationQuerySchema } from "@/validators/catalog.schema";

/**
 * Schema validate cho đơn hàng (T05.4, T06.1–T06.3 — UC12–UC15).
 * KHÔNG nhận `userId`, `totalAmount` hay `status` từ Frontend.
 */

/** Số điện thoại Việt Nam: bắt đầu bằng 0 hoặc +84, theo sau là 9–10 chữ số. */
const PHONE_PATTERN = /^(?:0|\+84)\d{9,10}$/;

function emptyToUndefined(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

/** POST /api/orders — tạo đơn hàng từ giỏ hiện tại. */
export const createOrderSchema = z.object({
  recipientName: z
    .string({ error: "Vui lòng nhập tên người nhận." })
    .trim()
    .min(1, "Vui lòng nhập tên người nhận.")
    .max(150, "Tên người nhận không được vượt quá 150 ký tự."),
  recipientPhone: z
    .string({ error: "Vui lòng nhập số điện thoại." })
    .trim()
    .regex(PHONE_PATTERN, "Số điện thoại không đúng định dạng."),
  shippingAddress: z
    .string({ error: "Vui lòng nhập địa chỉ giao hàng." })
    .trim()
    .min(1, "Vui lòng nhập địa chỉ giao hàng.")
    .max(500, "Địa chỉ giao hàng không được vượt quá 500 ký tự."),
  note: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(1000, "Ghi chú không được vượt quá 1000 ký tự.").optional(),
  ),
  paymentMethod: z.enum(["QR", "COD"], { error: "Phương thức thanh toán không hợp lệ." }),
});

export const ORDER_STATUS_VALUES = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPING",
  "DELIVERED",
  "CANCELLED",
  "DELIVERY_FAILED",
] as const;

/** GET /api/orders — lọc theo trạng thái + phân trang. */
export const orderListQuerySchema = paginationQuerySchema.extend({
  status: z.preprocess(emptyToUndefined, z.enum(ORDER_STATUS_VALUES).optional()),
});

export const orderIdParamSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã đơn hàng.").max(36, "Mã đơn hàng không hợp lệ."),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderListQueryInput = z.infer<typeof orderListQuerySchema>;
