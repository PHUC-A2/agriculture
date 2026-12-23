import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Catalog Service (T04 — UC07–UC10) — mock toàn bộ Repository, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  categoryRepo: {
    findActiveCategoryBySlug: vi.fn(),
    listActiveCategories: vi.fn(),
    listFeaturedCategories: vi.fn(),
    countActiveProductsByCategory: vi.fn(),
  },
  productRepo: {
    listFeaturedProducts: vi.fn(),
    listLatestProducts: vi.fn(),
    findActiveProductBySlug: vi.fn(),
    searchActiveProducts: vi.fn(),
  },
  settingsRepo: { listWebsiteSettings: vi.fn() },
}));

vi.mock("@/repositories/category.repository", () => m.categoryRepo);
vi.mock("@/repositories/product.repository", () => m.productRepo);
vi.mock("@/repositories/website-setting.repository", () => m.settingsRepo);

import {
  getCategoryDetail,
  getHomeData,
  getPublicProductDetail,
  getWebsiteSettings,
  listPublicCategories,
  listPublicProducts,
} from "@/services/catalog.service";

function categoryRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "cat-1",
    name: "Rau củ",
    slug: "rau-cu",
    description: "Rau củ tươi",
    imageUrl: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function productRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "p-1",
    categoryId: "cat-1",
    name: "Cà chua",
    slug: "ca-chua",
    shortDescription: "Cà chua sạch",
    description: "Mô tả dài",
    price: BigInt(25000),
    unit: "kg",
    stockQuantity: 10,
    origin: "Đà Lạt",
    specifications: "Trọng lượng: 1kg",
    thumbnailUrl: "https://img/p1.jpg",
    isFeatured: true,
    status: "ACTIVE" as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    category: { id: "cat-1", name: "Rau củ", slug: "rau-cu" },
    images: [{ imageUrl: "https://img/p1.jpg" }],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getWebsiteSettings (T04.4)", () => {
  it("ánh xạ đúng các setting key và dùng mặc định khi thiếu site_name", async () => {
    m.settingsRepo.listWebsiteSettings.mockResolvedValue([
      { settingKey: "site_name", settingValue: "  " },
      { settingKey: "contact_phone", settingValue: "0912345678" },
      { settingKey: "contact_email", settingValue: "a@b.vn" },
    ]);

    const result = await getWebsiteSettings();

    expect(result.siteName).toBe("Nông sản địa phương");
    expect(result.contactPhone).toBe("0912345678");
    expect(result.contactEmail).toBe("a@b.vn");
    expect(result.aboutContent).toBeNull();
    expect(result.contactAddress).toBeNull();
  });
});

describe("getHomeData (T04.1)", () => {
  it("gộp cấu hình, danh mục nổi bật và sản phẩm nổi bật/mới nhất", async () => {
    m.settingsRepo.listWebsiteSettings.mockResolvedValue([
      { settingKey: "site_name", settingValue: "Nông sản Việt" },
    ]);
    m.categoryRepo.listFeaturedCategories.mockResolvedValue([{ ...categoryRow(), productCount: 3 }]);
    m.productRepo.listFeaturedProducts.mockResolvedValue([productRow()]);
    m.productRepo.listLatestProducts.mockResolvedValue([productRow({ id: "p-2", slug: "p-2" })]);

    const result = await getHomeData();

    expect(result.settings.siteName).toBe("Nông sản Việt");
    expect(result.featuredCategories).toEqual([
      expect.objectContaining({ slug: "rau-cu", productCount: 3 }),
    ]);
    expect(result.featuredProducts).toHaveLength(1);
    expect(result.latestProducts).toHaveLength(1);
  });

  it("trả mảng rỗng khi chưa có dữ liệu sản phẩm/danh mục", async () => {
    m.settingsRepo.listWebsiteSettings.mockResolvedValue([]);
    m.categoryRepo.listFeaturedCategories.mockResolvedValue([]);
    m.productRepo.listFeaturedProducts.mockResolvedValue([]);
    m.productRepo.listLatestProducts.mockResolvedValue([]);

    const result = await getHomeData();

    expect(result.featuredCategories).toEqual([]);
    expect(result.featuredProducts).toEqual([]);
    expect(result.latestProducts).toEqual([]);
  });
});

describe("listPublicCategories (T04.2)", () => {
  it("gắn số sản phẩm đang kinh doanh, mặc định 0 khi không có", async () => {
    m.categoryRepo.listActiveCategories.mockResolvedValue([
      categoryRow({ id: "cat-1", slug: "rau-cu" }),
      categoryRow({ id: "cat-2", slug: "trai-cay" }),
    ]);
    m.categoryRepo.countActiveProductsByCategory.mockResolvedValue(new Map([["cat-1", 5]]));

    const result = await listPublicCategories();

    expect(result).toEqual([
      expect.objectContaining({ slug: "rau-cu", productCount: 5 }),
      expect.objectContaining({ slug: "trai-cay", productCount: 0 }),
    ]);
  });
});

describe("listPublicProducts (T04.2)", () => {
  it("chuẩn hóa khoảng giá và mặc định sort là newest", async () => {
    m.productRepo.searchActiveProducts.mockResolvedValue({ items: [productRow()], total: 25 });

    const result = await listPublicProducts({ page: 2, pageSize: 12, minPrice: 50000, maxPrice: 10000 });

    expect(m.productRepo.searchActiveProducts).toHaveBeenCalledWith(
      expect.objectContaining({ minPrice: 10000, maxPrice: 50000, sort: "newest", page: 2, pageSize: 12 }),
    );
    expect(result.pagination).toEqual({ page: 2, pageSize: 12, totalItems: 25, totalPages: 3 });
    expect(result.items[0]).toEqual(expect.objectContaining({ slug: "ca-chua", price: 25000, inStock: true }));
  });

  it("trả danh sách rỗng khi slug danh mục không tồn tại", async () => {
    m.categoryRepo.findActiveCategoryBySlug.mockResolvedValue(null);

    const result = await listPublicProducts({ page: 1, pageSize: 12, category: "khong-ton-tai" });

    expect(result.items).toEqual([]);
    expect(result.pagination.totalItems).toBe(0);
    expect(m.productRepo.searchActiveProducts).not.toHaveBeenCalled();
  });

  it("tra cứu theo danh mục đang hoạt động", async () => {
    m.categoryRepo.findActiveCategoryBySlug.mockResolvedValue(categoryRow({ id: "cat-9" }));
    m.productRepo.searchActiveProducts.mockResolvedValue({ items: [], total: 0 });

    await listPublicProducts({ page: 1, pageSize: 12, category: "rau-cu" });

    expect(m.productRepo.searchActiveProducts).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: "cat-9" }),
    );
  });
});

describe("getCategoryDetail (T04.3)", () => {
  it("ném 404 khi danh mục không tồn tại hoặc ngừng hoạt động", async () => {
    m.categoryRepo.findActiveCategoryBySlug.mockResolvedValue(null);

    await expect(getCategoryDetail("khong-ton-tai", 1, 12)).rejects.toMatchObject({ status: 404 });
  });

  it("trả chi tiết danh mục kèm danh sách sản phẩm", async () => {
    m.categoryRepo.findActiveCategoryBySlug.mockResolvedValue(categoryRow());
    m.productRepo.searchActiveProducts.mockResolvedValue({ items: [productRow()], total: 1 });

    const result = await getCategoryDetail("rau-cu", 1, 12);

    expect(result.category).toEqual(expect.objectContaining({ slug: "rau-cu", productCount: 1 }));
    expect(result.products.items).toHaveLength(1);
    expect(result.products.pagination.totalPages).toBe(1);
  });
});

describe("getPublicProductDetail (T04.3)", () => {
  it("ném 404 khi sản phẩm không tồn tại hoặc ngừng kinh doanh", async () => {
    m.productRepo.findActiveProductBySlug.mockResolvedValue(null);

    await expect(getPublicProductDetail("khong-ton-tai")).rejects.toMatchObject({ status: 404 });
  });

  it("ánh xạ ảnh với alt là tên sản phẩm và đánh dấu hết hàng", async () => {
    m.productRepo.findActiveProductBySlug.mockResolvedValue(
      productRow({ stockQuantity: 0, images: [{ imageUrl: "https://img/a.jpg" }, { imageUrl: "https://img/b.jpg" }] }),
    );

    const result = await getPublicProductDetail("ca-chua");

    expect(result.inStock).toBe(false);
    expect(result.price).toBe(25000);
    expect(result.images).toEqual([
      { imageUrl: "https://img/a.jpg", alt: "Cà chua" },
      { imageUrl: "https://img/b.jpg", alt: "Cà chua" },
    ]);
  });
});
