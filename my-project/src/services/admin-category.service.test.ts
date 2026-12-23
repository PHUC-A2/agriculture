import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Admin Category Service (T08.2 — UC19) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  categoryRepo: {
    listCategoriesAdmin: vi.fn(),
    findCategoryById: vi.fn(),
    findCategoryBySlug: vi.fn(),
    findCategoryByName: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    countProductsByCategory: vi.fn(),
    deleteCategory: vi.fn(),
    setCategoryActive: vi.fn(),
  },
  systemLogRepo: { createSystemLog: vi.fn() },
  media: { uploadImageFile: vi.fn(), deleteImageFile: vi.fn() },
}));

vi.mock("@/repositories/category.repository", () => m.categoryRepo);
vi.mock("@/repositories/system-log.repository", () => m.systemLogRepo);
vi.mock("@/services/admin-media.service", () => m.media);

import {
  createAdminCategory,
  deleteAdminCategory,
  listAdminCategories,
  updateAdminCategory,
} from "@/services/admin-category.service";

const ADMIN_ID = "admin-1";

function category(overrides: Record<string, unknown> = {}) {
  return {
    id: "cat-1",
    name: "Rau củ",
    slug: "rau-cu",
    description: null,
    imageUrl: null,
    isActive: true,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.categoryRepo.findCategoryByName.mockResolvedValue(null);
  m.categoryRepo.findCategoryBySlug.mockResolvedValue(null);
  m.categoryRepo.findCategoryById.mockResolvedValue(category());
  m.categoryRepo.createCategory.mockResolvedValue(category());
  m.categoryRepo.updateCategory.mockResolvedValue(category());
  m.categoryRepo.countProductsByCategory.mockResolvedValue(0);
  m.media.uploadImageFile.mockResolvedValue("/uploads/categories/new-category.png");
  m.media.deleteImageFile.mockResolvedValue(undefined);
});

describe("listAdminCategories", () => {
  it("trả danh sách kèm số lượng sản phẩm và phân trang", async () => {
    m.categoryRepo.listCategoriesAdmin.mockResolvedValue({
      items: [{ ...category(), _count: { products: 4 } }],
      total: 1,
    });

    const result = await listAdminCategories({ page: 1, pageSize: 10 });

    expect(result.items[0]).toMatchObject({ name: "Rau củ", productCount: 4 });
    expect(result.pagination).toEqual({ page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });
  });
});

describe("createAdminCategory", () => {
  it("báo 409 khi tên danh mục đã tồn tại", async () => {
    m.categoryRepo.findCategoryByName.mockResolvedValue(category());

    await expect(createAdminCategory(ADMIN_ID, { name: "Rau củ" })).rejects.toMatchObject({
      status: 409,
      fields: [{ field: "name" }],
    });
    expect(m.categoryRepo.createCategory).not.toHaveBeenCalled();
  });

  it("sinh slug an toàn từ tên khi bỏ trống", async () => {
    await createAdminCategory(ADMIN_ID, { name: "Rau củ" });

    expect(m.categoryRepo.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "rau-cu", name: "Rau củ" }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CREATE_CATEGORY" }),
    );
  });

  it("thêm hậu tố số khi slug sinh ra bị chiếm", async () => {
    m.categoryRepo.findCategoryBySlug
      .mockResolvedValueOnce(category())
      .mockResolvedValueOnce(null);

    await createAdminCategory(ADMIN_ID, { name: "Rau củ" });

    expect(m.categoryRepo.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "rau-cu-2" }),
    );
  });

  it("báo 409 khi slug người dùng nhập đã tồn tại", async () => {
    m.categoryRepo.findCategoryBySlug.mockResolvedValue(category());

    await expect(
      createAdminCategory(ADMIN_ID, { name: "Rau củ", slug: "rau-cu" }),
    ).rejects.toMatchObject({ status: 409, fields: [{ field: "slug" }] });
  });

  it("lưu ảnh xuống đĩa và gán URL khi có tệp ảnh", async () => {
    await createAdminCategory(
      ADMIN_ID,
      { name: "Rau củ" },
      { buffer: Buffer.from("x"), mimeType: "image/png", size: 100 },
    );

    expect(m.media.uploadImageFile).toHaveBeenCalledWith(
      expect.objectContaining({ mimeType: "image/png" }),
      "categories",
    );
    expect(m.categoryRepo.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: "/uploads/categories/new-category.png" }),
    );
  });
});

describe("updateAdminCategory", () => {
  it("báo 404 khi danh mục không tồn tại", async () => {
    m.categoryRepo.findCategoryById.mockResolvedValue(null);

    await expect(updateAdminCategory(ADMIN_ID, "cat-x", { name: "Rau củ" })).rejects.toMatchObject({
      status: 404,
    });
  });

  it("báo 409 khi tên trùng với danh mục khác", async () => {
    m.categoryRepo.findCategoryByName.mockResolvedValue(category({ id: "cat-other" }));

    await expect(updateAdminCategory(ADMIN_ID, "cat-1", { name: "Rau củ" })).rejects.toMatchObject({
      status: 409,
    });
    expect(m.categoryRepo.updateCategory).not.toHaveBeenCalled();
  });

  it("cập nhật danh mục và ghi nhật ký", async () => {
    await updateAdminCategory(ADMIN_ID, "cat-1", { name: "Rau củ", isActive: false });

    expect(m.categoryRepo.updateCategory).toHaveBeenCalledWith(
      "cat-1",
      expect.objectContaining({ name: "Rau củ", isActive: false }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE_CATEGORY" }),
    );
  });

  it("xóa tệp ảnh cũ trên đĩa khi thay bằng ảnh mới", async () => {
    m.categoryRepo.findCategoryById.mockResolvedValue(
      category({ imageUrl: "/uploads/categories/old-category.png" }),
    );

    await updateAdminCategory(
      ADMIN_ID,
      "cat-1",
      { name: "Rau củ" },
      { buffer: Buffer.from("x"), mimeType: "image/png", size: 100 },
    );

    expect(m.media.deleteImageFile).toHaveBeenCalledWith("/uploads/categories/old-category.png");
  });

  it("không xóa tệp khi ảnh không thay đổi", async () => {
    await updateAdminCategory(ADMIN_ID, "cat-1", { name: "Rau củ" });

    expect(m.media.deleteImageFile).not.toHaveBeenCalled();
  });
});

describe("deleteAdminCategory", () => {
  it("báo 404 khi danh mục không tồn tại", async () => {
    m.categoryRepo.findCategoryById.mockResolvedValue(null);

    await expect(deleteAdminCategory(ADMIN_ID, "cat-x")).rejects.toMatchObject({ status: 404 });
  });

  it("không xóa cứng mà chuyển ngừng hoạt động khi danh mục còn sản phẩm", async () => {
    m.categoryRepo.countProductsByCategory.mockResolvedValue(3);

    const result = await deleteAdminCategory(ADMIN_ID, "cat-1");

    expect(result).toEqual({ deactivated: true });
    expect(m.categoryRepo.setCategoryActive).toHaveBeenCalledWith("cat-1", false);
    expect(m.categoryRepo.deleteCategory).not.toHaveBeenCalled();
  });

  it("xóa cứng khi danh mục không còn sản phẩm", async () => {
    m.categoryRepo.countProductsByCategory.mockResolvedValue(0);
    m.categoryRepo.findCategoryById.mockResolvedValue(
      category({ imageUrl: "/uploads/categories/old-category.png" }),
    );

    const result = await deleteAdminCategory(ADMIN_ID, "cat-1");

    expect(result).toEqual({ deactivated: false });
    expect(m.categoryRepo.deleteCategory).toHaveBeenCalledWith("cat-1");
    expect(m.categoryRepo.setCategoryActive).not.toHaveBeenCalled();
    expect(m.media.deleteImageFile).toHaveBeenCalledWith("/uploads/categories/old-category.png");
  });
});
