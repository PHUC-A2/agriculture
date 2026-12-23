import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FolderTree } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { isServiceError } from "@/lib/service-error";
import { flattenSearchParams } from "@/lib/validation";
import { getCategoryDetail } from "@/services/catalog.service";
import { paginationQuerySchema } from "@/validators/catalog.schema";
import { Breadcrumb, Skeleton } from "@/components/ui";
import type { BreadcrumbItem } from "@/components/ui";
import { ProductGrid, ProductGridSkeleton, ProductImage, ProductPagination } from "@/components/products";

export interface CategoryDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** SEO cho trang danh mục — metadata lấy từ DB nên cần `"use cache"` (Cache Components). */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  "use cache";
  const { slug } = await params;

  try {
    const { category } = await getCategoryDetail(slug, 1, 1);
    return { title: category.name, description: category.description ?? undefined };
  } catch {
    return { title: "Không tìm thấy danh mục" };
  }
}

/** T04.3 — Trang danh mục (UC08). */
export default function CategoryDetailPage({ params, searchParams }: CategoryDetailPageProps) {
  return (
    <Suspense fallback={<CategorySkeleton />}>
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategoryContent({ params, searchParams }: CategoryDetailPageProps) {
  const { slug } = await params;
  const raw = flattenSearchParams(await searchParams);

  const parsedPage = paginationQuerySchema.safeParse(raw);
  const page = parsedPage.success ? parsedPage.data.page : 1;
  const pageSize = parsedPage.success ? parsedPage.data.pageSize : 12;

  let detail;
  try {
    detail = await getCategoryDetail(slug, page, pageSize);
  } catch (error) {
    if (isServiceError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  }

  const { category, products } = detail;

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Trang chủ", href: ROUTES.public.home },
    { label: "Sản phẩm", href: ROUTES.public.products },
    { label: category.name },
  ];

  return (
    <div className="mx-auto w-full max-w-page px-4 py-10">
      <Breadcrumb items={breadcrumbItems} />

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        {category.imageUrl && (
          <ProductImage
            src={category.imageUrl}
            alt={category.name}
            className="h-24 w-24 shrink-0 rounded-lg border border-border"
          />
        )}
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary md:text-3xl">
            <FolderTree className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-1 text-sm text-text-secondary">{category.description}</p>
          )}
          <p className="mt-1 text-sm text-text-tertiary">
            {products.pagination.totalItems} sản phẩm trong danh mục
          </p>
        </div>
      </div>

      <div className="mt-8">
        <ProductGrid
          products={products.items}
          emptyTitle="Danh mục chưa có sản phẩm"
          emptyDescription="Các sản phẩm thuộc danh mục này sẽ sớm được cập nhật."
        />
      </div>

      <div className="mt-8 flex justify-center">
        <ProductPagination
          page={products.pagination.page}
          totalPages={products.pagination.totalPages}
          basePath={ROUTES.public.category(slug)}
          query={raw}
        />
      </div>
    </div>
  );
}

function CategorySkeleton() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-10">
      <Skeleton className="h-4 w-56" />
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <Skeleton variant="rounded" className="h-24 w-24 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
      <div className="mt-8">
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}
