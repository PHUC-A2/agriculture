import { describe, expect, it } from "vitest";
import {
  getClientIp,
  getRequestOrigin,
  getSessionContext,
  getUserAgent,
} from "@/lib/request";

function makeRequest(headers: Record<string, string>, url = "http://localhost:3000/x"): Request {
  return new Request(url, { headers });
}

describe("getClientIp", () => {
  it("lấy IP đầu tiên trong x-forwarded-for", () => {
    expect(getClientIp(makeRequest({ "x-forwarded-for": "203.0.113.1, 70.41.3.18" }))).toBe(
      "203.0.113.1",
    );
  });

  it("fallback sang x-real-ip", () => {
    expect(getClientIp(makeRequest({ "x-real-ip": "198.51.100.7" }))).toBe("198.51.100.7");
  });

  it("fallback sang cf-connecting-ip", () => {
    expect(getClientIp(makeRequest({ "cf-connecting-ip": "192.0.2.9" }))).toBe("192.0.2.9");
  });

  it("trả về undefined khi không có header IP", () => {
    expect(getClientIp(makeRequest({}))).toBeUndefined();
  });
});

describe("getUserAgent", () => {
  it("trả về User-Agent khi có", () => {
    expect(getUserAgent(makeRequest({ "user-agent": "Vitest" }))).toBe("Vitest");
  });

  it("trả về undefined khi thiếu", () => {
    expect(getUserAgent(makeRequest({}))).toBeUndefined();
  });
});

describe("getSessionContext", () => {
  it("gom IP và User-Agent", () => {
    const context = getSessionContext(
      makeRequest({ "x-forwarded-for": "203.0.113.1", "user-agent": "Vitest" }),
    );
    expect(context).toEqual({ ipAddress: "203.0.113.1", userAgent: "Vitest" });
  });
});

describe("getRequestOrigin", () => {
  it("ưu tiên header Origin", () => {
    expect(getRequestOrigin(makeRequest({ origin: "https://nongsan.vn" }))).toBe(
      "https://nongsan.vn",
    );
  });

  it("tính từ URL khi thiếu header Origin", () => {
    expect(getRequestOrigin(makeRequest({}, "https://nongsan.vn/api/test"))).toBe(
      "https://nongsan.vn",
    );
  });
});
