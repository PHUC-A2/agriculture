import { z } from "zod";

/**
 * Chuẩn hóa và kiểm tra số điện thoại dùng chung cho mọi schema
 * (đăng ký, hồ sơ, địa chỉ, đơn hàng, cấu hình website).
 *
 * Người dùng thường nhập số kèm ký tự phân cách ("0912 345 678", "091.234.5678",
 * "1900 0000") nên cần bỏ khoảng trắng/dấu chấm/gạch/ngoặc trước khi kiểm tra định dạng.
 */

export const PHONE_MESSAGE = "Số điện thoại không đúng định dạng.";
export const PHONE_REQUIRED_MESSAGE = "Vui lòng nhập số điện thoại.";
export const PHONE_MAX_MESSAGE = "Số điện thoại không được vượt quá 20 ký tự.";

/** Bỏ khoảng trắng và ký tự phân cách, giữ lại chữ số và dấu `+` ở đầu. */
export function normalizePhone(value: string): string {
  return value.trim().replace(/[\s.\-()]/g, "");
}

/** SĐT Việt Nam sau chuẩn hóa: di động `0xxxxxxxxx`/`+84xxxxxxxxx` hoặc tổng đài `1900/1800xxxx`. */
export const PHONE_PATTERN = /^(?:(?:0|\+84)\d{9,10}|(?:1900|1800)\d{4,6})$/;

/** Chuỗi SĐT: chuẩn hóa ký tự phân cách rồi kiểm tra định dạng; thông báo lỗi tiếng Việt. */
export function phoneStringSchema(requiredMessage: string = PHONE_REQUIRED_MESSAGE) {
  return z.preprocess(
    (value) => (typeof value === "string" ? normalizePhone(value) : value),
    z
      .string({ error: requiredMessage })
      .max(20, PHONE_MAX_MESSAGE)
      .regex(PHONE_PATTERN, PHONE_MESSAGE),
  );
}
