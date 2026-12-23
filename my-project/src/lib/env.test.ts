import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { env, getEnv, getNumberEnv, parseDurationToSeconds, requireEnv } from "@/lib/env";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("getEnv", () => {
  it("trả về giá trị khi biến tồn tại", () => {
    process.env.TEST_ENV_KEY = "value";
    expect(getEnv("TEST_ENV_KEY")).toBe("value");
  });

  it("trả về undefined khi biến không tồn tại", () => {
    delete process.env.TEST_ENV_KEY;
    expect(getEnv("TEST_ENV_KEY")).toBeUndefined();
  });

  it("trả về undefined khi biến là chuỗi rỗng", () => {
    process.env.TEST_ENV_KEY = "";
    expect(getEnv("TEST_ENV_KEY")).toBeUndefined();
  });
});

describe("requireEnv", () => {
  it("trả về giá trị khi biến tồn tại", () => {
    process.env.TEST_REQUIRED = "abc";
    expect(requireEnv("TEST_REQUIRED")).toBe("abc");
  });

  it("ném lỗi tiếng Việt khi biến thiếu", () => {
    delete process.env.TEST_REQUIRED;
    expect(() => requireEnv("TEST_REQUIRED")).toThrowError(
      "Thiếu biến môi trường bắt buộc: TEST_REQUIRED. Vui lòng kiểm tra file .env",
    );
  });
});

describe("getNumberEnv", () => {
  it("trả về fallback khi biến không tồn tại", () => {
    delete process.env.TEST_NUMBER;
    expect(getNumberEnv("TEST_NUMBER", 42)).toBe(42);
  });

  it("ép kiểu số hợp lệ", () => {
    process.env.TEST_NUMBER = "7";
    expect(getNumberEnv("TEST_NUMBER", 42)).toBe(7);
  });

  it("trả về fallback khi giá trị không phải số", () => {
    process.env.TEST_NUMBER = "abc";
    expect(getNumberEnv("TEST_NUMBER", 42)).toBe(42);
  });
});

describe("parseDurationToSeconds", () => {
  it("mặc định đơn vị là giây khi không có hậu tố", () => {
    expect(parseDurationToSeconds("120", 0)).toBe(120);
  });

  it("chuyển đổi phút/giờ/ngày", () => {
    expect(parseDurationToSeconds("15m", 0)).toBe(900);
    expect(parseDurationToSeconds("2h", 0)).toBe(7200);
    expect(parseDurationToSeconds("7d", 0)).toBe(604800);
    expect(parseDurationToSeconds("900s", 0)).toBe(900);
  });

  it("trả về fallback khi chuỗi không hợp lệ", () => {
    expect(parseDurationToSeconds("abc", 900)).toBe(900);
    expect(parseDurationToSeconds("", 900)).toBe(900);
  });
});

describe("env helpers", () => {
  it("databaseUrl đọc từ DATABASE_URL", () => {
    process.env.DATABASE_URL = "mysql://user:pass@localhost:3306/agriculture";
    expect(env.databaseUrl).toBe("mysql://user:pass@localhost:3306/agriculture");
  });

  it("appUrl dùng mặc định localhost khi thiếu APP_URL", () => {
    delete process.env.APP_URL;
    expect(env.appUrl).toBe("http://localhost:3000");
  });
});
