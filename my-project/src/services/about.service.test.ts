import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Unit test cho About Service (T11 — UC27) — mock Repository + tầng media, không kết nối MySQL.
 * Bao phủ BR-17 (một bản ghi), BR-18 (chỉ PUBLISHED cho khách), BR-19 (sanitize), BR-20 (dọn ảnh).
 */
const m = vi.hoisted(() => ({
  aboutRepo: { getOrCreateAboutPage: vi.fn(), updateAboutPage: vi.fn() },
  systemLogRepo: { createSystemLog: vi.fn() },
  imageStorage: { deleteStoredImage: vi.fn() },
  media: { uploadImageFile: vi.fn() },
}));

vi.mock("@/repositories/about-page.repository", () => m.aboutRepo);
vi.mock("@/repositories/system-log.repository", () => m.systemLogRepo);
vi.mock("@/lib/image-storage", () => m.imageStorage);
vi.mock("@/services/admin-media.service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/admin-media.service")>();
  return { ...actual, uploadImageFile: m.media.uploadImageFile };
});

import {
  getAdminAboutPage,
  getPublicAboutPage,
  publishAboutPage,
  saveAboutDraft,
  updateAdminAboutPage,
  uploadAboutContentImage,
} from "@/services/about.service";
import type { AboutUpdateInput } from "@/validators/about.schema";

const ADMIN_ID = "admin-1";

function aboutRow(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(1),
    title: "Về chúng tôi",
    thumbnail: null,
    content: "<p>Nội dung</p>",
    status: "DRAFT",
    metaTitle: null,
    metaDescription: null,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-20T08:00:00Z"),
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(aboutRow());
  m.aboutRepo.updateAboutPage.mockImplementation(() => Promise.resolve(aboutRow()));
  m.media.uploadImageFile.mockResolvedValue("/uploads/about/new.png");
});

describe("getPublicAboutPage", () => {
  it("trả published=false khi bản ghi đang ở trạng thái DRAFT", async () => {
    m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(aboutRow({ status: "DRAFT" }));

    const result = await getPublicAboutPage();

    expect(result.published).toBe(false);
    expect(result.content).toBe("");
    expect(result.title).toBe("");
  });

  it("trả nội dung đã sanitize khi bản ghi PUBLISHED", async () => {
    m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(
      aboutRow({ status: "PUBLISHED", content: '<h1>Xin chào</h1><script>alert(1)</script>' }),
    );

    const result = await getPublicAboutPage();

    expect(result.published).toBe(true);
    expect(result.title).toBe("Về chúng tôi");
    expect(result.content).toContain("<h1>Xin chào</h1>");
    expect(result.content).not.toContain("script");
  });

  it("trả published=false khi PUBLISHED nhưng hoàn toàn rỗng (không tiêu đề, không ảnh, không nội dung)", async () => {
    m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(
      aboutRow({ status: "PUBLISHED", title: "", thumbnail: null, content: "<p>   </p>" }),
    );

    const result = await getPublicAboutPage();

    expect(result.published).toBe(false);
    expect(result.title).toBe("");
    expect(result.thumbnail).toBeNull();
    expect(result.content).toBe("");
  });

  it("trả published=true khi PUBLISHED có ảnh đại diện dù nội dung rỗng", async () => {
    m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(
      aboutRow({
        status: "PUBLISHED",
        title: "",
        thumbnail: "/uploads/about/thumb.png",
        content: "<p></p>",
      }),
    );

    const result = await getPublicAboutPage();

    expect(result.published).toBe(true);
    expect(result.title).toBe("");
    expect(result.thumbnail).toBe("/uploads/about/thumb.png");
    // Nội dung rỗng vẫn giữ nguyên HTML rỗng; frontend tự ẩn vùng nội dung.
    expect(result.content.replace(/<[^>]*>/g, "").trim()).toBe("");
  });
});

describe("getAdminAboutPage", () => {
  it("trả bản ghi kèm cả bản DRAFT và HTML đã sanitize", async () => {
    m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(
      aboutRow({ status: "DRAFT", content: '<p>x</p><iframe src="evil"></iframe>' }),
    );

    const result = await getAdminAboutPage();

    expect(result.id).toBe("1");
    expect(result.status).toBe("DRAFT");
    expect(result.content).toBe("<p>x</p>");
    expect(result.updatedAt).toBe("2026-12-20T08:00:00.000Z");
  });
});

describe("updateAdminAboutPage", () => {
  const input: AboutUpdateInput = {
    title: "Tiêu đề mới",
    thumbnail: undefined,
    content: "<p>Nội dung mới</p>",
    metaTitle: "SEO",
    metaDescription: "Mô tả",
  };

  it("cập nhật nội dung trên đúng một bản ghi và ghi nhật ký", async () => {
    await updateAdminAboutPage(ADMIN_ID, input);

    expect(m.aboutRepo.updateAboutPage).toHaveBeenCalledWith(
      BigInt(1),
      expect.objectContaining({ title: "Tiêu đề mới", content: "<p>Nội dung mới</p>" }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE_ABOUT_PAGE", userId: ADMIN_ID }),
    );
  });

  it("lưu ảnh đại diện mới và xóa tệp ảnh cũ trên SSD (BR-20)", async () => {
    m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(
      aboutRow({ thumbnail: "/uploads/about/old.png" }),
    );
    m.media.uploadImageFile.mockResolvedValue("/uploads/about/new.png");

    await updateAdminAboutPage(ADMIN_ID, input, {
      thumbnail: { buffer: Buffer.from("x"), mimeType: "image/png", size: 10 },
    });

    expect(m.media.uploadImageFile).toHaveBeenCalledWith(
      { buffer: expect.any(Buffer), mimeType: "image/png", size: 10 },
      "about",
    );
    expect(m.aboutRepo.updateAboutPage).toHaveBeenCalledWith(
      BigInt(1),
      expect.objectContaining({ thumbnail: "/uploads/about/new.png" }),
    );
    expect(m.imageStorage.deleteStoredImage).toHaveBeenCalledWith("/uploads/about/old.png");
  });

  it("xóa ảnh chèn trong nội dung không còn được tham chiếu (BR-20)", async () => {
    m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(
      aboutRow({ content: '<p>x</p><img src="/uploads/about/gone.png">' }),
    );

    await updateAdminAboutPage(ADMIN_ID, { ...input, content: "<p>x</p>" });

    expect(m.imageStorage.deleteStoredImage).toHaveBeenCalledWith("/uploads/about/gone.png");
  });

  it("không xóa tệp khi ảnh đại diện không đổi", async () => {
    await updateAdminAboutPage(ADMIN_ID, input);

    expect(m.imageStorage.deleteStoredImage).not.toHaveBeenCalled();
  });
});

describe("publishAboutPage / saveAboutDraft", () => {
  it("xuất bản đặt status=PUBLISHED và ghi nhật ký", async () => {
    m.aboutRepo.getOrCreateAboutPage.mockResolvedValue(aboutRow({ status: "PUBLISHED" }));

    const result = await publishAboutPage(ADMIN_ID);

    expect(m.aboutRepo.updateAboutPage).toHaveBeenCalledWith(BigInt(1), { status: "PUBLISHED" });
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "PUBLISH_ABOUT_PAGE" }),
    );
    expect(result.status).toBe("PUBLISHED");
  });

  it("lưu nháp đặt status=DRAFT và ghi nhật ký", async () => {
    m.aboutRepo.updateAboutPage.mockResolvedValue(aboutRow({ status: "DRAFT" }));

    const result = await saveAboutDraft(ADMIN_ID);

    expect(m.aboutRepo.updateAboutPage).toHaveBeenCalledWith(BigInt(1), { status: "DRAFT" });
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "SAVE_ABOUT_DRAFT" }),
    );
    expect(result.status).toBe("DRAFT");
  });
});

describe("uploadAboutContentImage", () => {
  it("trả URL ảnh trong thư mục about", async () => {
    m.media.uploadImageFile.mockResolvedValue("/uploads/about/abc.png");

    await expect(
      uploadAboutContentImage({ buffer: Buffer.from("x"), mimeType: "image/png", size: 10 }),
    ).resolves.toEqual({ url: "/uploads/about/abc.png" });
  });

  it("báo lỗi 422 khi định dạng ảnh không hợp lệ", async () => {
    await expect(
      uploadAboutContentImage({ buffer: Buffer.from("x"), mimeType: "text/plain", size: 10 }),
    ).rejects.toMatchObject({ status: 422 });
    expect(m.media.uploadImageFile).not.toHaveBeenCalled();
  });

  it("báo lỗi 500 khi URL trả về không nằm trong thư mục about", async () => {
    m.media.uploadImageFile.mockResolvedValue("/uploads/other/abc.png");

    await expect(
      uploadAboutContentImage({ buffer: Buffer.from("x"), mimeType: "image/png", size: 10 }),
    ).rejects.toMatchObject({ status: 500 });
  });
});
