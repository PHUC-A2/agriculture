import type { ReactNode } from "react";
import { PackageSearch } from "lucide-react";
import type { ProductSummaryDto } from "@/models/catalog.model";
import { EmptyState } from "@/components/ui";
import { ProductCard } from "./product-card";

export interface ProductGridProps {
  products: ProductSummaryDto[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

/**
 * Lưới sản phẩm responsive (2/3/4 cột) kèm trạng thái rỗng.
 * Dùng chung cho trang chủ, danh sách sản phẩm và trang danh mục.
 */
export function ProductGrid({
  products,
  emptyTitle = "Chưa có sản phẩm",
  emptyDescription,
  emptyAction,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface shadow-card">
        <EmptyState
          icon={<PackageSearch className="h-7 w-7" aria-hidden="true" />}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
