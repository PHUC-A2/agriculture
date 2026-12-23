import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Package } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { isServiceError } from "@/lib/service-error";
import { formatCurrency } from "@/lib/utils";
import type { ProductDetailDto } from "@/models/catalog.model";
import { getPublicProductDetail } from "@/services/catalog.service";
import { Badge, Breadcrumb, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui";
import type { BreadcrumbItem } from "@/components/ui";
import { AddToCartButton, ProductGallery } from "@/components/products";

export interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

/** SEO cho trang chi tiết sản phẩm — metadata lấy từ DB nên cần `"use cache"` (Cache Components). */
export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  "use cache";
  const { slug } = await params;

  try {
    const product = await getPublicProductDetail(slug);
    return {
      title: product.name,
      description: product.shortDescription ?? product.description ?? undefined,
    };
  } catch {
    return { title: "Không tìm thấy sản phẩm" };
  }
}

/** T04.3 — Trang chi tiết sản phẩm (UC10). */
export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}

async function ProductDetailContent({ params }: ProductDetailPageProps) {
  const { slug } = await params;

  let product: ProductDetailDto;
  try {
    product = await getPublicProductDetail(slug);
  } catch (error) {
    if (isServiceError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  }

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Trang chủ", href: ROUTES.public.home },
    { label: "Sản phẩm", href: ROUTES.public.products },
    ...(product.category
      ? [{ label: product.category.name, href: ROUTES.public.category(product.category.slug) }]
      : []),
    { label: product.name },
  ];

  return (
    <div className="mx-auto w-full max-w-page px-4 py-10">
      <Breadcrumb items={breadcrumbItems} />

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <ProductGallery
          images={product.images}
          productName={product.name}
          thumbnailUrl={product.thumbnailUrl}
        />

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {product.category && <Badge variant="neutral">{product.category.name}</Badge>}
            {product.isFeatured && <Badge variant="primary">Nổi bật</Badge>}
            {product.inStock ? (
              <Badge variant="success" dot>
                Còn hàng
              </Badge>
            ) : (
              <Badge variant="error" dot>
                Hết hàng
              </Badge>
            )}
          </div>

          <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary md:text-3xl">
            <Package className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
            {product.name}
          </h1>

          {product.shortDescription && (
            <p className="text-sm text-text-secondary">{product.shortDescription}</p>
          )}

          <p className="text-2xl font-semibold text-primary-700">{formatCurrency(product.price)}</p>

          <dl className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-text-tertiary">Đơn vị tính</dt>
              <dd className="mt-0.5 font-medium text-text-primary">{product.unit}</dd>
            </div>
            {product.origin && (
              <div>
                <dt className="text-text-tertiary">Xuất xứ</dt>
                <dd className="mt-0.5 font-medium text-text-primary">{product.origin}</dd>
              </div>
            )}
            <div>
              <dt className="text-text-tertiary">Tình trạng kho</dt>
              <dd className="mt-0.5 font-medium text-text-primary">
                {product.inStock ? `Còn ${product.stockQuantity} ${product.unit}` : "Tạm hết hàng"}
              </dd>
            </div>
          </dl>

          <AddToCartButton
            product={{
              id: product.id,
              name: product.name,
              slug: product.slug,
              thumbnailUrl: product.thumbnailUrl,
              unit: product.unit,
              price: product.price,
              stockQuantity: product.stockQuantity,
              inStock: product.inStock,
            }}
            size="lg"
            fullWidth
          />

          {!product.inStock && (
            <p className="text-xs text-text-tertiary">
              Sản phẩm hiện đã hết hàng nên chưa thể đặt mua. Vui lòng quay lại sau.
            </p>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mô tả sản phẩm</CardTitle>
          </CardHeader>
          <CardContent>
            {product.description ? (
              <p className="whitespace-pre-line">{product.description}</p>
            ) : (
              <p className="text-text-tertiary">Thông tin mô tả đang được cập nhật.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Đặc điểm nổi bật</CardTitle>
          </CardHeader>
          <CardContent>
            {product.specifications ? (
              <p className="whitespace-pre-line">{product.specifications}</p>
            ) : (
              <p className="text-text-tertiary">Thông tin đặc điểm đang được cập nhật.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-10">
      <Skeleton className="h-4 w-56" />
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <Skeleton variant="rounded" className="aspect-[4/3] w-full" />
        <div className="flex flex-col gap-4">
          <Skeleton variant="rounded" className="h-5 w-32" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton variant="rounded" className="h-9 w-32" />
          <Skeleton variant="rounded" className="h-28 w-full" />
          <Skeleton variant="rounded" className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
