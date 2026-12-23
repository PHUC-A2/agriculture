import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("password (Argon2id)", () => {
  it("hash rồi verify trả về true với mật khẩu đúng", async () => {
    const hash = await hashPassword("MatKhau@123");
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, "MatKhau@123")).toBe(true);
  });

  it("trả về false với mật khẩu sai", async () => {
    const hash = await hashPassword("MatKhau@123");
    expect(await verifyPassword(hash, "SaiMatKhau")).toBe(false);
  });

  it("hai lần hash cùng mật khẩu tạo ra salt khác nhau", async () => {
    const [a, b] = await Promise.all([hashPassword("MatKhau@123"), hashPassword("MatKhau@123")]);
    expect(a).not.toBe(b);
  });

  it("trả về false khi hash không hợp lệ (không ném lỗi)", async () => {
    expect(await verifyPassword("khong-phai-hash", "bat-ky")).toBe(false);
  });
});
