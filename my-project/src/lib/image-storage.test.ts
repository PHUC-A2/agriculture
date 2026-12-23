import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Unit test cho lưu trữ ảnh vật lý (T08) — mock `node:fs/promises`, không ghi thật lên đĩa.
 * Xác nhận ghi/xóa tệp trong `public/uploads` và chặn đường dẫn nguy hiểm.
 */
const m = vi.hoisted(() => ({
  fs: { mkdir: vi.fn(), writeFile: vi.fn(), unlink: vi.fn() },
  crypto: { randomUUID: vi.fn() },
}));

vi.mock("node:fs/promises", () => m.fs);
vi.mock("node:crypto", () => m.crypto);

import { deleteStoredImage, getUploadRoot, saveImage } from "@/lib/image-storage";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

beforeEach(() => {
  vi.resetAllMocks();
  m.fs.mkdir.mockResolvedValue(undefined);
  m.fs.writeFile.mockResolvedValue(undefined);
  m.fs.unlink.mockResolvedValue(undefined);
  m.crypto.randomUUID.mockReturnValue("uuid-123");
});

describe("getUploadRoot", () => {
  it("trỏ tới thư mục public/uploads trong dự án", () => {
    expect(getUploadRoot()).toBe(UPLOAD_ROOT);
  });
});

describe("saveImage", () => {
  it("tạo thư mục, ghi tệp và trả URL công khai theo MIME", async () => {
    const url = await saveImage(
      { buffer: Buffer.from("data"), mimeType: "image/jpeg" },
      "products",
    );

    expect(m.fs.mkdir).toHaveBeenCalledWith(path.join(UPLOAD_ROOT, "products"), {
      recursive: true,
    });
    expect(m.fs.writeFile).toHaveBeenCalledWith(
      path.join(UPLOAD_ROOT, "products", "uuid-123.jpg"),
      Buffer.from("data"),
    );
    expect(url).toBe("/uploads/products/uuid-123.jpg");
  });

  it("ánh xạ đúng phần mở rộng cho từng MIME", async () => {
    await expect(saveImage({ buffer: Buffer.from("x"), mimeType: "image/png" }, "avatars")).resolves.toBe(
      "/uploads/avatars/uuid-123.png",
    );
    await expect(
      saveImage({ buffer: Buffer.from("x"), mimeType: "image/webp" }, "avatars"),
    ).resolves.toBe("/uploads/avatars/uuid-123.webp");
    await expect(saveImage({ buffer: Buffer.from("x"), mimeType: "image/gif" }, "avatars")).resolves.toBe(
      "/uploads/avatars/uuid-123.gif",
    );
  });

  it("ném lỗi khi định dạng ảnh không được hỗ trợ", async () => {
    await expect(
      saveImage({ buffer: Buffer.from("x"), mimeType: "application/pdf" }, "products"),
    ).rejects.toThrow("Định dạng ảnh không được hỗ trợ");
    expect(m.fs.writeFile).not.toHaveBeenCalled();
  });
});

describe("deleteStoredImage", () => {
  it("xóa tệp vật lý tương ứng với URL đã lưu", async () => {
    await deleteStoredImage("/uploads/products/a.png");

    expect(m.fs.unlink).toHaveBeenCalledWith(path.join(UPLOAD_ROOT, "products", "a.png"));
  });

  it("bỏ qua URL rỗng hoặc không xác định", async () => {
    await deleteStoredImage(null);
    await deleteStoredImage(undefined);
    await deleteStoredImage("");

    expect(m.fs.unlink).not.toHaveBeenCalled();
  });

  it("bỏ qua URL không thuộc thư mục upload (dữ liệu ngoài)", async () => {
    await deleteStoredImage("https://cdn.example.com/a.png");

    expect(m.fs.unlink).not.toHaveBeenCalled();
  });

  it("chặn path traversal ra ngoài thư mục upload", async () => {
    await deleteStoredImage("/uploads/../../../secret.txt");

    expect(m.fs.unlink).not.toHaveBeenCalled();
  });

  it("không ném lỗi khi tệp không tồn tại", async () => {
    m.fs.unlink.mockRejectedValue(new Error("ENOENT"));

    await expect(deleteStoredImage("/uploads/products/missing.png")).resolves.toBeUndefined();
  });
});
