import { describe, expect, it } from "vitest";
import {
  normalizePriceRange,
  paginationQuerySchema,
  productListQuerySchema,
  productSortSchema,
  slugParamSchema,
} from "@/validators/catalog.schema";

describe("productSortSchema", () => {
  it("chấp nhận 3 giá trị sắp xếp", () => {
    for (const value of ["newest", "price_asc", "price_desc"] as const) {
      expect(productSortSchema.safeParse(value).success).toBe(true);
    }
  });

  it("từ chối giá trị sắp xếp không hợp lệ kèm thông báo tiếng Việt", () => {
    const result = productSortSchema.safeParse("price_random");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Kiểu sắp xếp không hợp lệ.");
    }
  });
});

describe("paginationQuerySchema", () => {
  it("áp dụng giá trị mặc định khi không truyền", () => {
    const result = paginationQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(12);
    }
  });

  it("ép kiểu chuỗi từ query string sang số", () => {
    const result = paginationQuerySchema.safeParse({ page: "3", pageSize: "24" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ page: 3, pageSize: 24 });
    }
  });

  it("coi chuỗi rỗng là không truyền (dùng mặc định)", () => {
    const result = paginationQuerySchema.safeParse({ page: "", pageSize: "" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(12);
    }
  });

  it("từ chối pageSize vượt quá 60", () => {
    const result = paginationQuerySchema.safeParse({ pageSize: "61" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Số phần tử mỗi trang tối đa là 60.");
    }
  });

  it("từ chối page nhỏ hơn 1", () => {
    const result = paginationQuerySchema.safeParse({ page: "0" });
    expect(result.success).toBe(false);
  });
});

describe("productListQuerySchema", () => {
  it("áp dụng mặc định phân trang và để trống các bộ lọc", () => {
    const result = productListQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(12);
      expect(result.data.keyword).toBeUndefined();
      expect(result.data.inStock).toBeUndefined();
      expect(result.data.sort).toBeUndefined();
    }
  });

  it("chuyển inStock 'true'/'1' thành true và 'false'/'0' thành false", () => {
    const on = productListQuerySchema.safeParse({ inStock: "true" });
    const one = productListQuerySchema.safeParse({ inStock: "1" });
    const off = productListQuerySchema.safeParse({ inStock: "false" });
    const zero = productListQuerySchema.safeParse({ inStock: "0" });
    expect(on.success && on.data.inStock).toBe(true);
    expect(one.success && one.data.inStock).toBe(true);
    expect(off.success && off.data.inStock).toBe(false);
    expect(zero.success && zero.data.inStock).toBe(false);
  });

  it("ép kiểu giá và từ khóa", () => {
    const result = productListQuerySchema.safeParse({
      keyword: "  gạo  ",
      minPrice: "10000",
      maxPrice: "50000",
      sort: "price_asc",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.keyword).toBe("gạo");
      expect(result.data.minPrice).toBe(10000);
      expect(result.data.maxPrice).toBe(50000);
      expect(result.data.sort).toBe("price_asc");
    }
  });

  it("từ chối giá âm", () => {
    const result = productListQuerySchema.safeParse({ minPrice: "-1" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Giá trị không được âm.");
    }
  });

  it("từ chối giá không phải số với thông báo tiếng Việt", () => {
    const result = productListQuerySchema.safeParse({ minPrice: "abc" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Giá tối thiểu phải là số nguyên.");
    }
  });
});

describe("normalizePriceRange", () => {
  it("giữ nguyên khi min ≤ max", () => {
    expect(normalizePriceRange({ minPrice: 1, maxPrice: 2 } as never)).toEqual({
      minPrice: 1,
      maxPrice: 2,
    });
  });

  it("hoán đổi khi min > max", () => {
    expect(normalizePriceRange({ minPrice: 5, maxPrice: 3 } as never)).toEqual({
      minPrice: 3,
      maxPrice: 5,
    });
  });

  it("giữ undefined khi chỉ có một đầu", () => {
    expect(normalizePriceRange({ minPrice: 5 } as never)).toEqual({
      minPrice: 5,
      maxPrice: undefined,
    });
  });
});

describe("slugParamSchema", () => {
  it("chấp nhận slug hợp lệ", () => {
    expect(slugParamSchema.safeParse({ slug: "rau-cu-tuoi" }).success).toBe(true);
  });

  it("từ chối slug rỗng", () => {
    const result = slugParamSchema.safeParse({ slug: "  " });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Thiếu mã tra cứu.");
    }
  });
});
