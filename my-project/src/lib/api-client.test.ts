import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest, ApiClientError } from "@/lib/api-client";

function mockFetch(response: Partial<Response> & { jsonValue?: unknown }) {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => {
    const { jsonValue, ...rest } = response;
    return {
      ok: false,
      status: 200,
      json: async () => jsonValue,
      ...rest,
    } as unknown as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiRequest", () => {
  it("bóc tách payload `{ data }` khi thành công", async () => {
    const fetchMock = mockFetch({ ok: true, status: 200, jsonValue: { data: { id: "u1" } } });

    const result = await apiRequest<{ id: string }>("/api/test");

    expect(result).toEqual({ id: "u1" });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBe("include");
    expect(init.method).toBe("GET");
  });

  it("gửi body JSON khi có method và body", async () => {
    const fetchMock = mockFetch({ ok: true, status: 200, jsonValue: { data: null } });

    await apiRequest("/api/test", { method: "PATCH", body: { a: 1 } });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
  });

  it("ném ApiClientError kèm status và fields khi server trả lỗi", async () => {
    mockFetch({
      ok: false,
      status: 422,
      jsonValue: {
        error: {
          message: "Dữ liệu không hợp lệ.",
          fields: [{ field: "email", message: "Email đã tồn tại." }],
        },
      },
    });

    await expect(apiRequest("/api/test")).rejects.toMatchObject({
      status: 422,
      message: "Dữ liệu không hợp lệ.",
    });

    try {
      await apiRequest("/api/test");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiClientError);
      expect((error as ApiClientError).fieldErrors()).toEqual({ email: "Email đã tồn tại." });
    }
  });

  it("dùng thông báo mặc định khi không có thân lỗi", async () => {
    mockFetch({ ok: false, status: 500, jsonValue: null });

    await expect(apiRequest("/api/test")).rejects.toMatchObject({
      status: 500,
      message: "Đã xảy ra lỗi. Vui lòng thử lại sau.",
    });
  });

  it("trả lỗi kết nối khi fetch thất bại", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("network error");
      }),
    );

    await expect(apiRequest("/api/test")).rejects.toMatchObject({
      status: 0,
      message: "Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.",
    });
  });
});
