import type { Category, Prisma } from "@/generated/prisma/client";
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

// ---------------------------------------------------------------------------
// T08.2 — Truy vấn phục vụ khu vực quản trị danh mục (UC19)
// ---------------------------------------------------------------------------

export type CategoryAdminRecord = Category & { _count: { products: number } };

export type ListCategoriesAdminParams = {
  keyword?: string;
  page: number;
  pageSize: number;
};

/** Danh sách danh mục (mọi trạng thái) kèm số sản phẩm + phân trang. */
export async function listCategoriesAdmin(
  params: ListCategoriesAdminParams,
): Promise<{ items: CategoryAdminRecord[]; total: number }> {
  const where: Prisma.CategoryWhereInput = params.keyword
    ? { name: { contains: params.keyword } }
    : {};
  const skip = (params.page - 1) * params.pageSize;

  const [items, total] = await prisma.$transaction([
    prisma.category.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: params.pageSize,
      include: { _count: { select: { products: true } } },
    }),
    prisma.category.count({ where }),
  ]);

  return { items, total };
}

export function findCategoryById(id: string): Promise<Category | null> {
  return prisma.category.findUnique({ where: { id } });
}

export function findCategoryBySlug(slug: string): Promise<Category | null> {
  return prisma.category.findUnique({ where: { slug } });
}

export function findCategoryByName(name: string): Promise<Category | null> {
  return prisma.category.findUnique({ where: { name } });
}

export type UpsertCategoryData = {
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
};

export function createCategory(data: UpsertCategoryData): Promise<Category> {
  return prisma.category.create({ data });
}

export function updateCategory(id: string, data: UpsertCategoryData): Promise<Category> {
  return prisma.category.update({ where: { id }, data });
}

/** Đếm toàn bộ sản phẩm (mọi trạng thái) thuộc danh mục — quyết định xóa cứng hay ẩn. */
export function countProductsByCategory(categoryId: string): Promise<number> {
  return prisma.product.count({ where: { categoryId } });
}

export function deleteCategory(id: string): Promise<Category> {
  return prisma.category.delete({ where: { id } });
}

export function setCategoryActive(id: string, isActive: boolean): Promise<Category> {
  return prisma.category.update({ where: { id }, data: { isActive } });
}
