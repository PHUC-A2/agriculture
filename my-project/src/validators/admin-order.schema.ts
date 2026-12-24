import { z } from "zod";
import { emailSchema } from "@/validators/auth.schema";
import { paginationQuerySchema } from "@/validators/catalog.schema";
import { ORDER_STATUS_VALUES } from "@/validators/order.schema";
import { phoneStringSchema } from "@/validators/phone";

/**
 * Schema validate cho quản trị đơn hàng/thanh toán/khách hàng (T09 — UC21–UC23).
 * Trạng thái đích LUÔN được kiểm tra lại ở Service theo quy trình mục 5.1;
 * KHÔNG nhận `userId`/`role`/`totalAmount` từ Frontend.
 */

function emptyToUndefined(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

function toBoolean(value: unknown): unknown {
  if (value === undefined || value === null || value === "") return undefined;
  if (value === true || value === "true" || value === "1" || value === 1) return true;
  if (value === false || value === "false" || value === "0" || value === 0) return false;
  return value;
}

function toNumber(value: unknown): unknown {
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return value;
}

const optionalText = (max: number, message: string) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, message).optional());

export const PAYMENT_METHOD_VALUES = ["QR", "COD"] as const;
export const PAYMENT_STATUS_VALUES = ["PENDING", "PAID", "FAILED", "REFUNDED"] as const;
export const CUSTOMER_STATUS_VALUES = ["ACTIVE", "LOCKED"] as const;

/** GET /api/admin/orders — tìm theo mã đơn/người nhận, lọc trạng thái & phương thức + phân trang. */
export const adminOrderListQuerySchema = paginationQuerySchema.extend({
  keyword: optionalText(100, "Từ khóa tìm kiếm tối đa 100 ký tự."),
  status: z.preprocess(emptyToUndefined, z.enum(ORDER_STATUS_VALUES).optional()),
  paymentMethod: z.preprocess(emptyToUndefined, z.enum(PAYMENT_METHOD_VALUES).optional()),
});

export type AdminOrderListQueryInput = z.infer<typeof adminOrderListQuerySchema>;

/** Trạng thái ADMIN được phép chuyển tới qua PATCH /status (không nhận PENDING_CONFIRMATION/CANCELLED). */
export const ORDER_TRANSITION_TARGETS = [
  "CONFIRMED",
  "PROCESSING",
  "SHIPPING",
  "DELIVERED",
  "DELIVERY_FAILED",
] as const;

/** PATCH /api/admin/orders/[id]/status — chuyển trạng thái theo quy trình. */
export const orderStatusUpdateSchema = z.object({
  status: z.enum(ORDER_TRANSITION_TARGETS, { error: "Trạng thái đơn hàng không hợp lệ." }),
  note: optionalText(500, "Ghi chú không được vượt quá 500 ký tự."),
});

export type OrderStatusUpdateInput = z.infer<typeof orderStatusUpdateSchema>;

/** POST /api/admin/orders/[id]/cancel — hủy đơn (hoàn tồn kho). */
export const orderCancelSchema = z.object({
  note: optionalText(500, "Lý do hủy không được vượt quá 500 ký tự."),
});

export type OrderCancelInput = z.infer<typeof orderCancelSchema>;

/** POST /api/admin/orders/[id]/payment/confirm — xác nhận thanh toán QR. */
export const paymentConfirmSchema = z.object({
  received: z.preprocess(
    toBoolean,
    z.boolean({ error: "Vui lòng xác nhận đã nhận tiền hoặc chưa nhận tiền." }),
  ),
  /** Nếu gửi kèm ⇒ đối chiếu với số tiền của đơn trước khi xác nhận. */
  amount: z.preprocess(
    toNumber,
    z
      .number({ error: "Số tiền không hợp lệ." })
      .int("Số tiền phải là số nguyên.")
      .nonnegative("Số tiền không được âm.")
      .optional(),
  ),
  bankReference: optionalText(150, "Mã giao dịch không được vượt quá 150 ký tự."),
  note: optionalText(500, "Ghi chú không được vượt quá 500 ký tự."),
});

export type PaymentConfirmInput = z.infer<typeof paymentConfirmSchema>;

/** PATCH /api/admin/orders/[id]/payment — xác nhận thu tiền COD / cập nhật trạng thái thanh toán. */
export const paymentUpdateSchema = z.object({
  status: z.enum(["PAID", "FAILED", "REFUNDED"], {
    error: "Trạng thái thanh toán không hợp lệ.",
  }),
  bankReference: optionalText(150, "Mã giao dịch không được vượt quá 150 ký tự."),
  note: optionalText(500, "Ghi chú không được vượt quá 500 ký tự."),
});

export type PaymentUpdateInput = z.infer<typeof paymentUpdateSchema>;

/** GET /api/admin/payments — tìm theo mã đơn/nội dung, lọc phương thức & trạng thái + phân trang. */
export const adminPaymentListQuerySchema = paginationQuerySchema.extend({
  keyword: optionalText(100, "Từ khóa tìm kiếm tối đa 100 ký tự."),
  paymentMethod: z.preprocess(emptyToUndefined, z.enum(PAYMENT_METHOD_VALUES).optional()),
  status: z.preprocess(emptyToUndefined, z.enum(PAYMENT_STATUS_VALUES).optional()),
});

export type AdminPaymentListQueryInput = z.infer<typeof adminPaymentListQuerySchema>;

/** GET /api/admin/users — danh sách khách hàng (role USER) + lọc trạng thái + phân trang. */
export const adminCustomerListQuerySchema = paginationQuerySchema.extend({
  keyword: optionalText(100, "Từ khóa tìm kiếm tối đa 100 ký tự."),
  status: z.preprocess(emptyToUndefined, z.enum(CUSTOMER_STATUS_VALUES).optional()),
});

export type AdminCustomerListQueryInput = z.infer<typeof adminCustomerListQuerySchema>;

/** PATCH /api/admin/users/[id]/status — khóa/mở khóa tài khoản khách hàng. */
export const customerStatusUpdateSchema = z.object({
  status: z.enum(CUSTOMER_STATUS_VALUES, { error: "Trạng thái tài khoản không hợp lệ." }),
  note: optionalText(500, "Ghi chú không được vượt quá 500 ký tự."),
});

export type CustomerStatusUpdateInput = z.infer<typeof customerStatusUpdateSchema>;

/**
 * PATCH /api/admin/users/[id] — ADMIN sửa hồ sơ khách hàng (họ tên, email, SĐT).
 * KHÔNG nhận `role`/`status`/`passwordHash`; trạng thái nằm ở endpoint riêng, vai trò không đổi.
 */
export const customerUpdateSchema = z.object({
  fullName: z
    .string({ error: "Vui lòng nhập họ và tên." })
    .trim()
    .min(1, "Vui lòng nhập họ và tên.")
    .max(150, "Họ và tên không được vượt quá 150 ký tự."),
  email: emailSchema,
  phone: z
    .union([z.literal(""), phoneStringSchema()])
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export type CustomerUpdateInput = z.infer<typeof customerUpdateSchema>;

export const userIdParamSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã khách hàng.").max(36, "Mã khách hàng không hợp lệ."),
});
