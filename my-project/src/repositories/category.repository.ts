import type { Category } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Repository: truy vấn bảng `categories`.
 * Các API công khai chỉ được trả về danh mục đang hoạt động (isActive = true).
 */

export function findActiveCategoryBySlug(slug: string): Promise<Category | null> {
  return prisma.category.findFirst({ where: { slug, isActive: true } });
}

export function listActiveCategories(): Promise<Category[]> {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
}

export type CategoryWithProductCount = Category & { productCount: number };

/**
 * Danh mục nổi bật cho trang chủ: chỉ gồm danh mục đang hoạt động và có sản phẩm đang kinh doanh,
 * sắp xếp theo số lượng sản phẩm giảm dần.
 */
export async function listFeaturedCategories(limit: number): Promise<CategoryWithProductCount[]> {
  const categories = await prisma.category.findMany({
    where: {
      isActive: true,
      products: { some: { status: "ACTIVE" } },
    },
    include: {
      _count: { select: { products: { where: { status: "ACTIVE" } } } },
    },
  });

  return categories
    .map((category) => {
      const { _count, ...rest } = category;
      return { ...rest, productCount: _count.products };
    })
    .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name, "vi"))
    .slice(0, limit);
}

/** Đếm số sản phẩm đang kinh doanh của từng danh mục đang hoạt động. */
export async function countActiveProductsByCategory(): Promise<Map<string, number>> {
  const groups = await prisma.product.groupBy({
    by: ["categoryId"],
    where: { status: "ACTIVE" },
    _count: { _all: true },
  });

  return new Map(groups.map((group) => [group.categoryId, group._count._all]));
}
