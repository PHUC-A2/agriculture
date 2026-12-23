import { describe, expect, it } from "vitest";
import { PHONE_MESSAGE, normalizePhone, phoneStringSchema } from "./phone";

describe("normalizePhone", () => {
  it("bỏ khoảng trắng giữa các nhóm số", () => {
    expect(normalizePhone("0912 345 678")).toBe("0912345678");
  });

  it("bỏ dấu chấm, gạch và ngoặc", () => {
    expect(normalizePhone("(091) 234-5678")).toBe("0912345678");
    expect(normalizePhone("091.234.5678")).toBe("0912345678");
  });

  it("giữ dấu + ở đầu và cắt khoảng trắng thừa", () => {
    expect(normalizePhone(" +84 912 345 678 ")).toBe("+84912345678");
  });
});

describe("phoneStringSchema", () => {
  it("chấp nhận số di động nhập kèm ký tự phân cách", () => {
    const result = phoneStringSchema().safeParse("0912 345 678");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("0912345678");
  });

  it("chấp nhận số tổng đài dạng 1900 / 1800", () => {
    expect(phoneStringSchema().safeParse("1900 0000").success).toBe(true);
    expect(phoneStringSchema().safeParse("1800 1234").success).toBe(true);
  });

  it("chấp nhận số đầu +84", () => {
    const result = phoneStringSchema().safeParse("+84 912 345 678");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("+84912345678");
  });

  it("từ chối chuỗi không phải số điện thoại", () => {
    const result = phoneStringSchema().safeParse("abc");
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe(PHONE_MESSAGE);
  });

  it("báo lỗi tiếng Việt khi bỏ trống", () => {
    const result = phoneStringSchema().safeParse("");
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe(PHONE_MESSAGE);
  });
});
