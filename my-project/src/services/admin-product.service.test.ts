import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Admin Product Service (T08.3 — UC20) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  productRepo: {
    listProductsAdmin: vi.fn(),
    findAdminProductById: vi.fn(),
    findProductBySlugAnyStatus: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    setProductStatus: vi.fn(),
    countOrderItemsByProduct: vi.fn(),
    deleteProduct: vi.fn(),
    createProductImages: vi.fn(),
    findProductImageById: vi.fn(),
    countProductImages: vi.fn(),
    deleteProductImage: vi.fn(),
    reorderProductImages: vi.fn(),
  },
  categoryRepo: { findCategoryById: vi.fn() },
  inventoryRepo: { adjustInventoryTransaction: vi.fn() },
  systemLogRepo: { createSystemLog: vi.fn() },
  media: { uploadImageFile: vi.fn(), uploadImageFiles: vi.fn() },
}));

vi.mock("@/repositories/product.repository", () => m.productRepo);
vi.mock("@/repositories/category.repository", () => m.categoryRepo);
vi.mock("@/repositories/inventory.repository", () => m.inventoryRepo);
vi.mock("@/repositories/system-log.repository", () => m.systemLogRepo);
vi.mock("@/services/admin-media.service", () => m.media);

import {
  addAdminProductImages,
  createAdminProduct,
  deleteAdminProduct,
  deleteAdminProductImage,
  getAdminProduct,
  listAdminProducts,
  reorderAdminProductImages,
  updateAdminProduct,
} from "@/services/admin-product.service";
import type { ProductInput } from "@/validators/product.schema";

const ADMIN_ID = "admin-1";

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: "p-1",
    categoryId: "cat-1",
    name: "Gạo ST25",
    slug: "gao-st25",
    shortDescription: null,
    description: null,
    price: BigInt(120000),
    unit: "kg",
    stockQuantity: 10,
    origin: null,
    specifications: null,
    thumbnailUrl: null,
    isFeatured: false,
    status: "ACTIVE",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    category: { id: "cat-1", name: "Gạo", slug: "gao" },
    images: [],
    ...overrides,
  };
}

const INPUT: ProductInput = {
  name: "Gạo ST25",
  slug: undefined,
  categoryId: "cat-1",
  shortDescription: undefined,
  description: undefined,
  price: 120000,
  unit: "kg",
  stockQuantity: 5,
  origin: undefined,
  specifications: undefined,
  thumbnailUrl: undefined,
  isFeatured: undefined,
  status: undefined,
};

beforeEach(() => {
  vi.resetAllMocks();
  m.categoryRepo.findCategoryById.mockResolvedValue({ id: "cat-1", name: "Gạo", slug: "gao" });
  m.productRepo.findProductBySlugAnyStatus.mockResolvedValue(null);
  m.productRepo.findAdminProductById.mockResolvedValue(product());
  m.productRepo.createProduct.mockResolvedValue(product());
  m.productRepo.updateProduct.mockResolvedValue(product());
  m.productRepo.countOrderItemsByProduct.mockResolvedValue(0);
  m.productRepo.countProductImages.mockResolvedValue(0);
  m.media.uploadImageFiles.mockResolvedValue(["https://cdn/a.png"]);
  m.media.uploadImageFile.mockResolvedValue("https://cdn/thumb.png");
});

describe("listAdminProducts", () => {
  it("trả danh sách rút gọn kèm phân trang", async () => {
    m.productRepo.listProductsAdmin.mockResolvedValue({ items: [product()], total: 1 });

    const result = await listAdminProducts({ page: 1, pageSize: 10 });

    expect(result.items[0]).toMatchObject({ name: "Gạo ST25", price: 120000, stockQuantity: 10 });
    expect(result.pagination).toEqual({ page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });
  });
});

describe("getAdminProduct", () => {
  it("báo 404 khi sản phẩm không tồn tại", async () => {
    m.productRepo.findAdminProductById.mockResolvedValue(null);

    await expect(getAdminProduct("p-x")).rejects.toMatchObject({ status: 404 });
  });

  it("trả chi tiết sản phẩm kèm ảnh", async () => {
    m.productRepo.findAdminProductById.mockResolvedValue(
      product({ images: [{ id: "img-1", imageUrl: "https://cdn/a.png", sortOrder: 0 }] }),
    );

    const dto = await getAdminProduct("p-1");

    expect(dto.images).toHaveLength(1);
    expect(dto.price).toBe(120000);
  });
});

describe("createAdminProduct", () => {
  it("báo 422 khi danh mục không tồn tại", async () => {
    m.categoryRepo.findCategoryById.mockResolvedValue(null);

    await expect(createAdminProduct(ADMIN_ID, INPUT)).rejects.toMatchObject({
      status: 422,
      fields: [{ field: "categoryId" }],
    });
    expect(m.productRepo.createProduct).not.toHaveBeenCalled();
  });

  it("báo 409 khi slug người dùng nhập đã tồn tại", async () => {
    m.productRepo.findProductBySlugAnyStatus.mockResolvedValue(product({ id: "p-other" }));

    await expect(createAdminProduct(ADMIN_ID, { ...INPUT, slug: "gao-st25" })).rejects.toMatchObject({
      status: 409,
      fields: [{ field: "slug" }],
    });
  });

  it("tạo sản phẩm với tồn kho 0 rồi ghi lịch sử nhập kho khởi tạo", async () => {
    m.productRepo.createProduct.mockResolvedValue(product({ id: "p-new" }));
    m.productRepo.findAdminProductById.mockResolvedValue(product({ id: "p-new" }));

    const dto = await createAdminProduct(ADMIN_ID, INPUT);

    expect(m.productRepo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "gao-st25", stockQuantity: 0 }),
    );
    expect(m.inventoryRepo.adjustInventoryTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ productId: "p-new", changeType: "IMPORT", quantityChange: 5 }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CREATE_PRODUCT" }),
    );
    expect(dto.id).toBe("p-new");
  });

  it("không ghi lịch sử kho khi tồn kho khởi tạo bằng 0", async () => {
    await createAdminProduct(ADMIN_ID, { ...INPUT, stockQuantity: 0 });

    expect(m.inventoryRepo.adjustInventoryTransaction).not.toHaveBeenCalled();
  });
});

describe("updateAdminProduct", () => {
  it("báo 404 khi sản phẩm không tồn tại", async () => {
    m.productRepo.findAdminProductById.mockResolvedValue(null);

    await expect(updateAdminProduct(ADMIN_ID, "p-x", INPUT)).rejects.toMatchObject({ status: 404 });
  });

  it("giữ nguyên tồn kho khi chênh lệch bằng 0", async () => {
    m.productRepo.findAdminProductById.mockResolvedValue(product({ stockQuantity: 5 }));

    await updateAdminProduct(ADMIN_ID, "p-1", { ...INPUT, stockQuantity: 5 });

    expect(m.productRepo.updateProduct).toHaveBeenCalledWith(
      "p-1",
      expect.objectContaining({ stockQuantity: 5 }),
    );
    expect(m.inventoryRepo.adjustInventoryTransaction).not.toHaveBeenCalled();
  });

  it("ghi lịch sử nhập kho khi tăng tồn kho", async () => {
    m.productRepo.findAdminProductById.mockResolvedValue(product({ stockQuantity: 10 }));

    await updateAdminProduct(ADMIN_ID, "p-1", { ...INPUT, stockQuantity: 15 });

    expect(m.inventoryRepo.adjustInventoryTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ changeType: "IMPORT", quantityChange: 5 }),
    );
  });

  it("ghi lịch sử điều chỉnh khi giảm tồn kho", async () => {
    m.productRepo.findAdminProductById.mockResolvedValue(product({ stockQuantity: 10 }));

    await updateAdminProduct(ADMIN_ID, "p-1", { ...INPUT, stockQuantity: 4 });

    expect(m.inventoryRepo.adjustInventoryTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ changeType: "ADJUST", quantityChange: -6 }),
    );
  });
});

describe("deleteAdminProduct", () => {
  it("chuyển ngừng kinh doanh khi sản phẩm đã có giao dịch", async () => {
    m.productRepo.countOrderItemsByProduct.mockResolvedValue(2);

    const result = await deleteAdminProduct(ADMIN_ID, "p-1");

    expect(result).toEqual({ deactivated: true });
    expect(m.productRepo.setProductStatus).toHaveBeenCalledWith("p-1", "INACTIVE");
    expect(m.productRepo.deleteProduct).not.toHaveBeenCalled();
  });

  it("xóa cứng khi sản phẩm chưa phát sinh giao dịch", async () => {
    const result = await deleteAdminProduct(ADMIN_ID, "p-1");

    expect(result).toEqual({ deactivated: false });
    expect(m.productRepo.deleteProduct).toHaveBeenCalledWith("p-1");
  });
});

describe("addAdminProductImages", () => {
  it("báo 422 khi không có ảnh nào được chọn", async () => {
    await expect(addAdminProductImages(ADMIN_ID, "p-1", [])).rejects.toMatchObject({
      status: 422,
      fields: [{ field: "images" }],
    });
  });

  it("tải ảnh và thêm vào bộ ảnh nối tiếp thứ tự hiện có", async () => {
    m.productRepo.countProductImages.mockResolvedValue(3);

    await addAdminProductImages(ADMIN_ID, "p-1", [
      { buffer: Buffer.from("x"), mimeType: "image/png", size: 100 },
    ]);

    expect(m.media.uploadImageFiles).toHaveBeenCalled();
    expect(m.productRepo.createProductImages).toHaveBeenCalledWith("p-1", ["https://cdn/a.png"], 3);
  });
});

describe("deleteAdminProductImage", () => {
  it("báo 404 khi ảnh không thuộc sản phẩm", async () => {
    m.productRepo.findProductImageById.mockResolvedValue({ id: "img-1", productId: "other" });

    await expect(deleteAdminProductImage(ADMIN_ID, "p-1", "img-1")).rejects.toMatchObject({
      status: 404,
    });
    expect(m.productRepo.deleteProductImage).not.toHaveBeenCalled();
  });

  it("xóa ảnh khi thuộc đúng sản phẩm", async () => {
    m.productRepo.findProductImageById.mockResolvedValue({ id: "img-1", productId: "p-1" });

    await deleteAdminProductImage(ADMIN_ID, "p-1", "img-1");

    expect(m.productRepo.deleteProductImage).toHaveBeenCalledWith("img-1");
  });
});

describe("reorderAdminProductImages", () => {
  it("báo 422 khi danh sách ảnh không hợp lệ", async () => {
    m.productRepo.findProductImageById.mockResolvedValue(null);

    await expect(reorderAdminProductImages(ADMIN_ID, "p-1", ["img-x"])).rejects.toMatchObject({
      status: 422,
      fields: [{ field: "imageIds" }],
    });
    expect(m.productRepo.reorderProductImages).not.toHaveBeenCalled();
  });

  it("sắp xếp lại thứ tự khi ảnh thuộc sản phẩm", async () => {
    m.productRepo.findProductImageById.mockResolvedValue({ id: "img-1", productId: "p-1" });

    await reorderAdminProductImages(ADMIN_ID, "p-1", ["img-1"]);

    expect(m.productRepo.reorderProductImages).toHaveBeenCalledWith("p-1", ["img-1"]);
  });
});
