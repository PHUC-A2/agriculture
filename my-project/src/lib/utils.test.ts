import { describe, expect, it } from "vitest";
import { cn, formatCurrency, normalizeWhitespace, slugify } from "@/lib/utils";

describe("cn", () => {
  it("gộp class và xử lý xung đột (class sau thắng)", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("bỏ qua giá trị falsy", () => {
    expect(cn("text-sm", false, undefined, null, "font-bold")).toBe("text-sm font-bold");
  });

  it("trả về chuỗi rỗng khi không có input", () => {
    expect(cn()).toBe("");
  });
});

describe("formatCurrency", () => {
  it("định dạng số theo vi-VN VND", () => {
    const result = formatCurrency(1_000_000);
    expect(result).toContain("1.000.000");
    expect(result).toContain("₫");
  });

  it("hỗ trợ bigint", () => {
    expect(formatCurrency(BigInt(1234))).toContain("1.234");
  });

  it("giá trị 0 vẫn hợp lệ", () => {
    expect(formatCurrency(0)).toContain("0");
  });
});

describe("normalizeWhitespace", () => {
  it("trim và gộp khoảng trắng", () => {
    expect(normalizeWhitespace("  Rau   củ\tĐà  Lạt ")).toBe("Rau củ Đà Lạt");
  });
});

describe("slugify", () => {
  it("chuyển tiếng Việt có dấu thành slug", () => {
    expect(slugify("Rau Củ Đà Lạt")).toBe("rau-cu-da-lat");
  });

  it("loại bỏ ký tự đặc biệt và gộp dấu gạch", () => {
    expect(slugify("Cà chua -- đỏ!!")).toBe("ca-chua-do");
  });

  it("giữ số trong slug", () => {
    expect(slugify("  Sản phẩm 2024  ")).toBe("san-pham-2024");
  });
});
