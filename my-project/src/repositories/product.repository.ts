import type { Prisma, Product } from "@/generated/prisma/client";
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
