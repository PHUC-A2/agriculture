import { describe, expect, it, vi } from "vitest";
import { apiErrors, created, errorResponse, handleRoute, ok } from "@/lib/api-response";

describe("ok / created", () => {
  it("ok trả về 200 với cấu trúc { data }", async () => {
    const response = ok({ id: 1 });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: { id: 1 } });
  });

  it("ok hỗ trợ status tùy chỉnh", async () => {
    expect(ok({ id: 1 }, 202).status).toBe(202);
  });

  it("created trả về 201", async () => {
    const response = created({ id: 2 });
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ data: { id: 2 } });
  });
});

describe("errorResponse", () => {
  it("trả về { error: { message } } không có fields", async () => {
    const response = errorResponse("Có lỗi xảy ra", 400);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: { message: "Có lỗi xảy ra" } });
  });

  it("bao gồm fields khi được truyền", async () => {
    const fields = [{ field: "email", message: "Email không hợp lệ" }];
    const response = errorResponse("Dữ liệu không hợp lệ", 422, fields);
    await expect(response.json()).resolves.toEqual({
      error: { message: "Dữ liệu không hợp lệ", fields },
    });
  });
});

describe("apiErrors", () => {
  it("đúng HTTP status cho từng loại lỗi", () => {
    expect(apiErrors.badRequest().status).toBe(400);
    expect(apiErrors.unauthorized().status).toBe(401);
    expect(apiErrors.forbidden().status).toBe(403);
    expect(apiErrors.notFound().status).toBe(404);
    expect(apiErrors.conflict().status).toBe(409);
    expect(apiErrors.validation().status).toBe(422);
    expect(apiErrors.serverError().status).toBe(500);
  });

  it("message mặc định bằng tiếng Việt", async () => {
    await expect(apiErrors.unauthorized().json()).resolves.toEqual({
      error: { message: "Bạn cần đăng nhập để thực hiện thao tác này." },
    });
    await expect(apiErrors.serverError().json()).resolves.toEqual({
      error: { message: "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau." },
    });
  });
});

describe("handleRoute", () => {
  it("trả về kết quả của handler khi thành công", async () => {
    const response = await handleRoute(async () => ok({ ok: true }));
    expect(response.status).toBe(200);
  });

  it("bắt lỗi và trả về 500 tiếng Việt, không lộ stack trace", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await handleRoute(async () => {
      throw new Error("boom");
    });
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: { message: "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau." },
    });
    expect(consoleSpy).toHaveBeenCalled();
  });
});
