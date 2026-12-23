import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Unit test cho About Service (T11 — UC27) — mock Repository + tầng media, không kết nối MySQL.
 * Bao phủ: CRUD nhiều bài viết, BR-18 (chỉ PUBLISHED cho khách), BR-19 (sanitize), BR-20 (dọn ảnh).
 */
const m = vi.hoisted(() => ({
  aboutRepo: {
    createAboutPage: vi.fn(),
    updateAboutPage: vi.fn(),
    findAboutPageById: vi.fn(),
    findAboutPageBySlug: vi.fn(),
    deleteAboutPage: vi.fn(),
    listAboutPagesAdmin: vi.fn(),
    listPublishedAboutPages: vi.fn(),
  },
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
  createAdminAboutPage,
  deleteAdminAboutPage,
  getAdminAboutPageById,
  getPublicAboutPageBySlug,
  listAdminAboutPages,
  listPublicAboutPages,
  updateAdminAboutPage,
  uploadAboutContentImage,
} from "@/services/about.service";
import type { AboutInput } from "@/validators/about.schema";

const ADMIN_ID = "admin-1";

function aboutRow(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(1),
    slug: "ve-chung-toi",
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
  m.aboutRepo.findAboutPageBySlug.mockResolvedValue(null);
  m.aboutRepo.findAboutPageById.mockResolvedValue(aboutRow());
  m.aboutRepo.createAboutPage.mockResolvedValue(aboutRow());
  m.aboutRepo.updateAboutPage.mockImplementation(() => Promise.resolve(aboutRow()));
  m.aboutRepo.deleteAboutPage.mockResolvedValue(aboutRow());
  m.media.uploadImageFile.mockResolvedValue("/uploads/about/new.png");
});

describe("listPublicAboutPages", () => {
  it("chỉ lấy bản PUBLISHED và tạo đoạn trích cho danh sách", async () => {
    m.aboutRepo.listPublishedAboutPages.mockResolvedValue([
      aboutRow({
        status: "PUBLISHED",
        metaDescription: null,
        content: "<p>Giới thiệu</p><script>x</script>",
      }),
    ]);

    const result = await listPublicAboutPages();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ slug: "ve-chung-toi", title: "Về chúng tôi" });
    expect(result[0].excerpt).toContain("Giới thiệu");
    expect(result[0].excerpt).not.toContain("script");
  });

  it("ưu tiên SEO Description làm đoạn trích khi có", async () => {
    m.aboutRepo.listPublishedAboutPages.mockResolvedValue([
      aboutRow({ status: "PUBLISHED", metaDescription: "Mô tả SEO", content: "<p>Nội dung</p>" }),
    ]);

    const result = await listPublicAboutPages();

    expect(result[0].excerpt).toBe("Mô tả SEO");
  });
});

describe("getPublicAboutPageBySlug", () => {
  it("báo 404 khi không tìm thấy bài viết", async () => {
    m.aboutRepo.findAboutPageBySlug.mockResolvedValue(null);

    await expect(getPublicAboutPageBySlug("khong-co")).rejects.toMatchObject({ status: 404 });
  });

  it("báo 404 khi bài viết đang ở trạng thái DRAFT", async () => {
    m.aboutRepo.findAboutPageBySlug.mockResolvedValue(aboutRow({ status: "DRAFT" }));

    await expect(getPublicAboutPageBySlug("ve-chung-toi")).rejects.toMatchObject({ status: 404 });
  });

  it("trả nội dung đã sanitize khi bài viết PUBLISHED", async () => {
    m.aboutRepo.findAboutPageBySlug.mockResolvedValue(
      aboutRow({ status: "PUBLISHED", content: '<h1>Xin chào</h1><script>alert(1)</script>' }),
    );

    const result = await getPublicAboutPageBySlug("ve-chung-toi");

    expect(result.slug).toBe("ve-chung-toi");
    expect(result.content).toContain("<h1>Xin chào</h1>");
    expect(result.content).not.toContain("script");
  });
});

describe("listAdminAboutPages", () => {
  it("tính phân trang từ tổng số bản ghi", async () => {
    m.aboutRepo.listAboutPagesAdmin.mockResolvedValue({ items: [aboutRow()], total: 25 });

    const result = await listAdminAboutPages({ page: 2, pageSize: 10 });

    expect(result.items[0]).toMatchObject({ id: "1", slug: "ve-chung-toi", status: "DRAFT" });
    expect(result.pagination).toEqual({ page: 2, pageSize: 10, totalItems: 25, totalPages: 3 });
  });
});

describe("getAdminAboutPageById", () => {
  it("báo 404 khi id không phải số", async () => {
    await expect(getAdminAboutPageById("abc")).rejects.toMatchObject({ status: 404 });
    expect(m.aboutRepo.findAboutPageById).not.toHaveBeenCalled();
  });

  it("báo 404 khi không tồn tại", async () => {
    m.aboutRepo.findAboutPageById.mockResolvedValue(null);

    await expect(getAdminAboutPageById("99")).rejects.toMatchObject({ status: 404 });
  });

  it("trả DTO đã sanitize kèm cả bản DRAFT", async () => {
    m.aboutRepo.findAboutPageById.mockResolvedValue(
      aboutRow({ status: "DRAFT", content: '<p>x</p><iframe src="evil"></iframe>' }),
    );

    const result = await getAdminAboutPageById("1");

    expect(result.id).toBe("1");
    expect(result.status).toBe("DRAFT");
    expect(result.content).toBe("<p>x</p>");
    expect(result.updatedAt).toBe("2026-12-20T08:00:00.000Z");
  });
});

describe("createAdminAboutPage", () => {
  const input: AboutInput = { title: "Về chúng tôi", content: "<p>Nội dung</p>" };

  it("sinh slug an toàn từ tiêu đề khi bỏ trống và mặc định DRAFT", async () => {
    await createAdminAboutPage(ADMIN_ID, input);

    expect(m.aboutRepo.createAboutPage).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "ve-chung-toi", title: "Về chúng tôi", status: "DRAFT" }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CREATE_ABOUT_PAGE", userId: ADMIN_ID }),
    );
  });

  it("thêm hậu tố số khi slug sinh ra bị chiếm", async () => {
    m.aboutRepo.findAboutPageBySlug
      .mockResolvedValueOnce(aboutRow())
      .mockResolvedValueOnce(null);

    await createAdminAboutPage(ADMIN_ID, input);

    expect(m.aboutRepo.createAboutPage).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "ve-chung-toi-2" }),
    );
  });

  it("báo 409 khi slug người dùng nhập đã tồn tại", async () => {
    m.aboutRepo.findAboutPageBySlug.mockResolvedValue(aboutRow());

    await expect(
      createAdminAboutPage(ADMIN_ID, { ...input, slug: "ve-chung-toi" }),
    ).rejects.toMatchObject({ status: 409, fields: [{ field: "slug" }] });
    expect(m.aboutRepo.createAboutPage).not.toHaveBeenCalled();
  });

  it("xuất bản ngay thì ghi nhật ký PUBLISH_ABOUT_PAGE", async () => {
    m.aboutRepo.createAboutPage.mockResolvedValue(aboutRow({ status: "PUBLISHED" }));

    const result = await createAdminAboutPage(ADMIN_ID, { ...input, status: "PUBLISHED" });

    expect(m.aboutRepo.createAboutPage).toHaveBeenCalledWith(
      expect.objectContaining({ status: "PUBLISHED" }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "PUBLISH_ABOUT_PAGE" }),
    );
    expect(result.status).toBe("PUBLISHED");
  });
});

describe("updateAdminAboutPage", () => {
  const input: AboutInput = { title: "Tiêu đề mới", content: "<p>Nội dung mới</p>" };

  it("báo 404 khi bài viết không tồn tại", async () => {
    m.aboutRepo.findAboutPageById.mockResolvedValue(null);

    await expect(updateAdminAboutPage(ADMIN_ID, "1", input)).rejects.toMatchObject({ status: 404 });
  });

  it("cập nhật nội dung và ghi nhật ký", async () => {
    await updateAdminAboutPage(ADMIN_ID, "1", input);

    expect(m.aboutRepo.updateAboutPage).toHaveBeenCalledWith(
      BigInt(1),
      expect.objectContaining({ title: "Tiêu đề mới", content: "<p>Nội dung mới</p>" }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE_ABOUT_PAGE", userId: ADMIN_ID }),
    );
  });

  it("giữ trạng thái cũ khi input không truyền status", async () => {
    m.aboutRepo.findAboutPageById.mockResolvedValue(aboutRow({ status: "PUBLISHED" }));

    await updateAdminAboutPage(ADMIN_ID, "1", input);

    expect(m.aboutRepo.updateAboutPage).toHaveBeenCalledWith(
      BigInt(1),
      expect.objectContaining({ status: "PUBLISHED" }),
    );
  });

  it("xóa ảnh đại diện cũ trên SSD khi thay ảnh mới (BR-20)", async () => {
    m.aboutRepo.findAboutPageById.mockResolvedValue(
      aboutRow({ thumbnail: "/uploads/about/old.png" }),
    );

    await updateAdminAboutPage(ADMIN_ID, "1", { ...input, thumbnail: "/uploads/about/new.png" });

    expect(m.imageStorage.deleteStoredImage).toHaveBeenCalledWith("/uploads/about/old.png");
  });

  it("xóa ảnh chèn trong nội dung không còn được tham chiếu (BR-20)", async () => {
    m.aboutRepo.findAboutPageById.mockResolvedValue(
      aboutRow({ content: '<p>x</p><img src="/uploads/about/gone.png">' }),
    );

    await updateAdminAboutPage(ADMIN_ID, "1", { ...input, content: "<p>x</p>" });

    expect(m.imageStorage.deleteStoredImage).toHaveBeenCalledWith("/uploads/about/gone.png");
  });

  it("không xóa tệp khi ảnh đại diện không đổi", async () => {
    await updateAdminAboutPage(ADMIN_ID, "1", input);

    expect(m.imageStorage.deleteStoredImage).not.toHaveBeenCalled();
  });
});

describe("deleteAdminAboutPage", () => {
  it("báo 404 khi bài viết không tồn tại", async () => {
    m.aboutRepo.findAboutPageById.mockResolvedValue(null);

    await expect(deleteAdminAboutPage(ADMIN_ID, "1")).rejects.toMatchObject({ status: 404 });
  });

  it("xóa bài viết cùng ảnh đại diện + ảnh trong nội dung và ghi nhật ký (BR-20)", async () => {
    m.aboutRepo.findAboutPageById.mockResolvedValue(
      aboutRow({
        thumbnail: "/uploads/about/thumb.png",
        content: '<img src="/uploads/about/inline.png">',
      }),
    );

    const result = await deleteAdminAboutPage(ADMIN_ID, "1");

    expect(result).toEqual({ deleted: true });
    expect(m.aboutRepo.deleteAboutPage).toHaveBeenCalledWith(BigInt(1));
    expect(m.imageStorage.deleteStoredImage).toHaveBeenCalledWith("/uploads/about/thumb.png");
    expect(m.imageStorage.deleteStoredImage).toHaveBeenCalledWith("/uploads/about/inline.png");
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "DELETE_ABOUT_PAGE" }),
    );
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
