import { describe, expect, it } from "vitest";
import {
  OTP_LENGTH,
  generateOtp,
  generateRandomToken,
  generateSessionId,
  hashToken,
  safeCompare,
} from "@/lib/tokens";

describe("generateRandomToken", () => {
  it("trả về chuỗi base64url an toàn cho URL", () => {
    const token = generateRandomToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("sinh token khác nhau mỗi lần gọi", () => {
    expect(generateRandomToken()).not.toBe(generateRandomToken());
  });

  it("tôn trọng số byte đầu vào (16 byte → 22 ký tự base64url)", () => {
    expect(generateRandomToken(16)).toHaveLength(22);
  });
});

describe("hashToken", () => {
  it("trả về chuỗi SHA-256 hex ổn định và không chứa bản rõ", () => {
    const token = "token-bi-mat";
    const hash = hashToken(token);
    expect(hash).toBe(hashToken(token));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
  });
});

describe("safeCompare", () => {
  it("trả về true khi hai chuỗi giống nhau", () => {
    expect(safeCompare("token-abc", "token-abc")).toBe(true);
  });

  it("trả về false khi hai chuỗi khác nhau", () => {
    expect(safeCompare("token-abc", "token-abd")).toBe(false);
  });

  it("trả về false (không ném lỗi) khi độ dài khác nhau", () => {
    expect(safeCompare("abc", "abcd")).toBe(false);
  });
});

describe("generateOtp", () => {
  it("trả về đúng OTP_LENGTH chữ số", () => {
    const otp = generateOtp();
    expect(otp).toHaveLength(OTP_LENGTH);
    expect(otp).toMatch(/^\d{6}$/);
  });

  it("tôn trọng độ dài tùy chỉnh", () => {
    expect(generateOtp(4)).toMatch(/^\d{4}$/);
  });
});

describe("generateSessionId", () => {
  it("trả về UUID v4", () => {
    expect(generateSessionId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });
});
