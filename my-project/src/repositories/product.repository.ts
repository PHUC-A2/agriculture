import type { Prisma, Product, ProductImage, ProductStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { ProductSort } from "@/validators/catalog.schema";

/**
 * Repository: truy vấn bảng `products` (+ `product_images`, `categories`).
 * Mọi truy vấn phục vụ giao diện công khai đều ràng buộc `status = ACTIVE`.
 */

export const PRODUCT_LIST_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { sortOrder: "asc" }, select: { imageUrl: true } },
} satisfies Prisma.ProductInclude;

export const PRODUCT_DETAIL_INCLUDE = {
  category: { select: { id: true, name: true, slug: true, isActive: true } },
  images: { orderBy: { sortOrder: "asc" }, select: { imageUrl: true } },
} satisfies Prisma.ProductInclude;

export type ProductListItem = Prisma.ProductGetPayload<{ include: typeof PRODUCT_LIST_INCLUDE }>;
export type ProductDetailRecord = Prisma.ProductGetPayload<{ include: typeof PRODUCT_DETAIL_INCLUDE }>;

export function listFeaturedProducts(limit: number): Promise<ProductListItem[]> {
  return prisma.product.findMany({
    where: { status: "ACTIVE", isFeatured: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: PRODUCT_LIST_INCLUDE,
  });
}

export function listLatestProducts(limit: number): Promise<ProductListItem[]> {
  return prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: PRODUCT_LIST_INCLUDE,
  });
}

export function findActiveProductBySlug(slug: string): Promise<ProductDetailRecord | null> {
  return prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: PRODUCT_DETAIL_INCLUDE,
  });
}

/** Lấy sản phẩm theo ID (dùng cho giỏ hàng/đặt hàng — không ràng buộc trạng thái). */
export function findProductById(id: string): Promise<Product | null> {
  return prisma.product.findUnique({ where: { id } });
}

/** Lấy nhiều sản phẩm theo danh sách ID (dùng khi hợp nhất giỏ Guest). */
export function findProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return prisma.product.findMany({ where: { id: { in: ids } } });
}

export type SearchProductsParams = {
  keyword?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort: ProductSort;
  page: number;
  pageSize: number;
};

function buildProductWhere(params: SearchProductsParams): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { status: "ACTIVE" };

  if (params.keyword) {
    where.name = { contains: params.keyword };
  }
  if (params.categoryId) {
    where.categoryId = params.categoryId;
  }
  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    where.price = {
      ...(params.minPrice !== undefined ? { gte: BigInt(params.minPrice) } : {}),
      ...(params.maxPrice !== undefined ? { lte: BigInt(params.maxPrice) } : {}),
    };
  }
  if (params.inStock) {
    where.stockQuantity = { gt: 0 };
  }

  return where;
}

function buildProductOrderBy(sort: ProductSort): Prisma.ProductOrderByWithRelationInput[] {
  if (sort === "price_asc") return [{ price: "asc" }, { name: "asc" }];
  if (sort === "price_desc") return [{ price: "desc" }, { name: "asc" }];
  return [{ createdAt: "desc" }, { name: "asc" }];
}

/** Tìm kiếm/lọc/sắp xếp sản phẩm đang kinh doanh kèm phân trang. */
export async function searchActiveProducts(
  params: SearchProductsParams,
): Promise<{ items: ProductListItem[]; total: number }> {
  const where = buildProductWhere(params);
  const skip = (params.page - 1) * params.pageSize;

  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      orderBy: buildProductOrderBy(params.sort),
      skip,
      take: params.pageSize,
      include: PRODUCT_LIST_INCLUDE,
    }),
    prisma.product.count({ where }),
  ]);

  return { items, total };
}

// ---------------------------------------------------------------------------
// T08.3 — Truy vấn phục vụ khu vực quản trị sản phẩm & hình ảnh (UC20)
// ---------------------------------------------------------------------------

export const ADMIN_PRODUCT_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  images: {
    orderBy: { sortOrder: "asc" },
    select: { id: true, imageUrl: true, sortOrder: true },
  },
} satisfies Prisma.ProductInclude;

export type AdminProductRecord = Prisma.ProductGetPayload<{ include: typeof ADMIN_PRODUCT_INCLUDE }>;

export type ListProductsAdminParams = {
  keyword?: string;
  categoryId?: string;
  status?: ProductStatus;
  sort: ProductSort;
  page: number;
  pageSize: number;
};

/** Danh sách sản phẩm (mọi trạng thái) kèm danh mục/ảnh + phân trang cho quản trị. */
export async function listProductsAdmin(
  params: ListProductsAdminParams,
): Promise<{ items: AdminProductRecord[]; total: number }> {
  const where: Prisma.ProductWhereInput = {};
  if (params.keyword) where.name = { contains: params.keyword };
  if (params.categoryId) where.categoryId = params.categoryId;
  if (params.status) where.status = params.status;

  const skip = (params.page - 1) * params.pageSize;
  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      orderBy: buildProductOrderBy(params.sort),
      skip,
      take: params.pageSize,
      include: ADMIN_PRODUCT_INCLUDE,
    }),
    prisma.product.count({ where }),
  ]);

  return { items, total };
}

export function findAdminProductById(id: string): Promise<AdminProductRecord | null> {
  return prisma.product.findUnique({ where: { id }, include: ADMIN_PRODUCT_INCLUDE });
}

/** Lấy sản phẩm theo slug bất kể trạng thái (kiểm tra trùng khi tạo/cập nhật). */
export function findProductBySlugAnyStatus(slug: string): Promise<Product | null> {
  return prisma.product.findUnique({ where: { slug } });
}

export type UpsertProductData = {
  categoryId: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  price: bigint;
  unit: string;
  stockQuantity: number;
  origin: string | null;
  specifications: string | null;
  thumbnailUrl: string | null;
  isFeatured: boolean;
  status: ProductStatus;
};

export function createProduct(data: UpsertProductData): Promise<Product> {
  return prisma.product.create({ data });
}

export function updateProduct(id: string, data: UpsertProductData): Promise<Product> {
  return prisma.product.update({ where: { id }, data });
}

export function setProductStatus(id: string, status: ProductStatus): Promise<Product> {
  return prisma.product.update({ where: { id }, data: { status } });
}

/** Đếm số dòng sản phẩm đã xuất hiện trong đơn hàng — quyết định xóa cứng hay ẩn. */
export function countOrderItemsByProduct(productId: string): Promise<number> {
  return prisma.orderItem.count({ where: { productId } });
}

/**
 * Xóa cứng sản phẩm cùng toàn bộ ảnh của nó trong một giao dịch.
 * Phải xóa `product_images` trước vì khóa ngoại `product_images.product_id` là `ON DELETE RESTRICT`.
 */
export async function deleteProductWithImages(id: string): Promise<void> {
  await prisma.$transaction([
    prisma.productImage.deleteMany({ where: { productId: id } }),
    prisma.product.delete({ where: { id } }),
  ]);
}

/** Thêm nhiều ảnh cho sản phẩm, đánh số thứ tự nối tiếp từ `startOrder`. */
export function createProductImages(
  productId: string,
  urls: string[],
  startOrder: number,
): Promise<Prisma.BatchPayload> {
  return prisma.productImage.createMany({
    data: urls.map((imageUrl, index) => ({ productId, imageUrl, sortOrder: startOrder + index })),
  });
}

export function findProductImageById(id: string): Promise<ProductImage | null> {
  return prisma.productImage.findUnique({ where: { id } });
}

export function countProductImages(productId: string): Promise<number> {
  return prisma.productImage.count({ where: { productId } });
}

export function deleteProductImage(id: string): Promise<ProductImage> {
  return prisma.productImage.delete({ where: { id } });
}

/** Sắp xếp lại `sort_order` của ảnh theo thứ tự id mong muốn trong một giao dịch. */
export async function reorderProductImages(productId: string, orderedIds: string[]): Promise<void> {
  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.productImage.updateMany({ where: { id, productId }, data: { sortOrder: index } }),
    ),
  );
}
