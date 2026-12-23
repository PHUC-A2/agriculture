import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  flattenSearchParams,
  readJsonBody,
  searchParamsToObject,
  toApiErrorFields,
  validate,
} from "@/lib/validation";

function parseOrThrow(schema: z.ZodType, input: unknown) {
  const result = schema.safeParse(input);
  if (result.success) throw new Error("Dữ liệu phải không hợp lệ để kiểm thử.");
  return result.error;
}

describe("toApiErrorFields", () => {
  it("map path đơn thành field và giữ message tiếng Việt", () => {
    const error = parseOrThrow(
      z.object({ email: z.string().email("Email không đúng định dạng.") }),
      { email: "sai-dinh-dang" },
    );
    const fields = toApiErrorFields(error);
    expect(fields[0]).toEqual({ field: "email", message: "Email không đúng định dạng." });
  });

  it("dùng 'form' khi lỗi ở cấp gốc (không có path)", () => {
    const error = parseOrThrow(
      z.object({ a: z.string() }).refine(() => false, { message: "Lỗi chung." }),
      { a: "x" },
    );
    expect(toApiErrorFields(error)[0].field).toBe("form");
  });

  it("nối path lồng nhau bằng dấu chấm", () => {
    const error = parseOrThrow(
      z.object({ items: z.array(z.object({ qty: z.number().min(0, "Số lượng không được âm.") })) }),
      { items: [{ qty: -1 }] },
    );
    const fields = toApiErrorFields(error);
    expect(fields[0].field).toBe("items.0.qty");
    expect(fields[0].message).toBe("Số lượng không được âm.");
  });
});

describe("validate", () => {
  it("trả success + data khi dữ liệu hợp lệ", () => {
    const result = validate(z.object({ a: z.string() }), { a: "x" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toEqual({ a: "x" });
  });

  it("trả fields khi dữ liệu không hợp lệ", () => {
    const result = validate(z.object({ a: z.string() }), { a: 1 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fields.length).toBeGreaterThan(0);
      expect(result.fields[0].field).toBe("a");
    }
  });
});

describe("readJsonBody", () => {
  function makeRequest(body?: string): Request {
    return new Request("http://localhost:3000/api/test", {
      method: "POST",
      body,
    });
  }

  it("trả về object rỗng khi body rỗng", async () => {
    expect(await readJsonBody(makeRequest())).toEqual({});
  });

  it("parse JSON hợp lệ", async () => {
    expect(await readJsonBody(makeRequest('{"a":1}'))).toEqual({ a: 1 });
  });

  it("trả về null khi JSON không hợp lệ", async () => {
    expect(await readJsonBody(makeRequest("{khong-phai-json"))).toBeNull();
  });
});

describe("searchParamsToObject", () => {
  it("chuyển URLSearchParams thành object chuỗi phẳng", () => {
    expect(searchParamsToObject(new URLSearchParams("a=1&b=hai"))).toEqual({ a: "1", b: "hai" });
  });

  it("trả về object rỗng khi không có tham số", () => {
    expect(searchParamsToObject(new URLSearchParams(""))).toEqual({});
  });
});

describe("flattenSearchParams", () => {
  it("giữ nguyên giá trị chuỗi", () => {
    expect(flattenSearchParams({ keyword: "gạo", page: "2" })).toEqual({ keyword: "gạo", page: "2" });
  });

  it("chỉ lấy giá trị đầu tiên khi tham số lặp lại", () => {
    expect(flattenSearchParams({ sort: ["price_asc", "price_desc"] })).toEqual({ sort: "price_asc" });
  });

  it("bỏ qua tham số undefined và mảng rỗng", () => {
    expect(flattenSearchParams({ keyword: undefined, category: [] })).toEqual({});
  });
});
