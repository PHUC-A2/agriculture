import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { RotateCcw, SearchX, ShoppingBag } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { flattenSearchParams } from "@/lib/validation";
import { listPublicCategories, listPublicProducts } from "@/services/catalog.service";
import { productListQuerySchema } from "@/validators/catalog.schema";
import { Breadcrumb, EmptyState, Skeleton } from "@/components/ui";
import {
  ProductFilters,
  ProductGrid,
  ProductGridSkeleton,
  ProductPagination,
  type ProductFilterValues,
} from "@/components/products";

export const metadata: Metadata = {
  title: "Sản phẩm",
  description:
    "Tìm kiếm, lọc và sắp xếp nông sản địa phương theo danh mục, khoảng giá và tình trạng còn hàng.",
};

const RESET_LINK =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border-strong px-4 text-sm font-medium text-text-primary transition-colors duration-150 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";

export interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** T04.2 — Danh sách, tìm kiếm, lọc & sắp xếp sản phẩm (UC09). */
export default function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <Suspense fallback={<ProductsSkeleton />}>
      <ProductsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductsContent({ searchParams }: ProductsPageProps) {
  const raw = flattenSearchParams(await searchParams);
  const parsed = productListQuerySchema.safeParse(raw);

  if (!parsed.success) {
    return (
      <div className="mx-auto w-full max-w-page px-4 py-10">
        <Breadcrumb items={[{ label: "Trang chủ", href: ROUTES.public.home }, { label: "Sản phẩm" }]} />
        <div className="mt-6 rounded-lg border border-border bg-surface shadow-card">
          <EmptyState
            icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
            title="Bộ lọc không hợp lệ"
            description="Tham số tìm kiếm không đúng định dạng. Vui lòng xóa bộ lọc và thử lại."
            action={
              <Link href={ROUTES.public.products} className={RESET_LINK}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Xóa bộ lọc
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const query = parsed.data;
  const [categories, products] = await Promise.all([
    listPublicCategories(),
    listPublicProducts(query),
  ]);

  const filterValues: ProductFilterValues = {
    keyword: query.keyword,
    category: query.category,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    inStock: query.inStock,
    sort: query.sort ?? "newest",
  };

  const hasFilters = Boolean(
    query.keyword ||
      query.category ||
      query.minPrice !== undefined ||
      query.maxPrice !== undefined ||
      query.inStock,
  );

  const { items, pagination } = products;

  return (
    <div className="mx-auto w-full max-w-page px-4 py-10">
      <Breadcrumb items={[{ label: "Trang chủ", href: ROUTES.public.home }, { label: "Sản phẩm" }]} />

      <div className="mt-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary">
          <ShoppingBag className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
          Sản phẩm
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          {pagination.totalItems > 0
            ? `${pagination.totalItems} sản phẩm phù hợp`
            : "Chưa có sản phẩm phù hợp với bộ lọc hiện tại"}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <ProductFilters categories={categories} values={filterValues} />

        <div className="flex-1">
          <ProductGrid
            products={items}
            emptyTitle="Không tìm thấy sản phẩm"
            emptyDescription="Thử thay đổi từ khóa hoặc bộ lọc để tìm được nông sản phù hợp."
            emptyAction={
              hasFilters ? (
                <Link href={ROUTES.public.products} className={RESET_LINK}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Xóa bộ lọc
                </Link>
              ) : undefined
            }
          />

          <div className="mt-8 flex justify-center">
            <ProductPagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              basePath={ROUTES.public.products}
              query={raw}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-10">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-4 h-8 w-52" />
      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <div className="hidden w-[260px] shrink-0 lg:block">
          <Skeleton variant="rounded" className="h-[420px] w-full" />
        </div>
        <div className="flex-1">
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    </div>
  );
}
