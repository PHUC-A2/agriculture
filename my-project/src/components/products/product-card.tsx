"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { formatCurrency } from "@/lib/utils";
import type { ProductSummaryDto } from "@/models/catalog.model";
import { Badge, Card } from "@/components/ui";
import { AddToCartButton } from "./add-to-cart-button";
import { ProductImage } from "./product-image";

export interface ProductCardProps {
  product: ProductSummaryDto;
}

/**
 * Thẻ sản phẩm (T04 — q-ui.md): ảnh, tên, xuất xứ, đơn vị tính, giá,
 * trạng thái còn hàng và nút thêm giỏ.
 */
export function ProductCard({ product }: ProductCardProps) {
  return (
    <Card variant="interactive" padding="none" className="flex flex-col overflow-hidden">
      <Link
        href={ROUTES.public.productDetail(product.slug)}
        className="group flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
      >
        <div className="relative">
          <ProductImage
            src={product.thumbnailUrl}
            alt={product.name}
            className="aspect-[4/3] w-full transition-transform duration-200 group-hover:scale-[1.02]"
          />
          {product.isFeatured && (
            <Badge variant="primary" size="sm" className="absolute left-2 top-2">
              Nổi bật
            </Badge>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-1.5 p-3">
          <h3 className="line-clamp-2 text-sm font-semibold text-text-primary">{product.name}</h3>

          {product.origin && (
            <p className="flex items-center gap-1 text-xs text-text-tertiary">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="line-clamp-1">{product.origin}</span>
            </p>
          )}

          <p className="text-xs text-text-tertiary">Đơn vị: {product.unit}</p>

          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
            <span className="text-base font-semibold text-primary-700">
              {formatCurrency(product.price)}
            </span>
            {product.inStock ? (
              <Badge variant="success" size="sm" dot>
                Còn hàng
              </Badge>
            ) : (
              <Badge variant="error" size="sm" dot>
                Hết hàng
              </Badge>
            )}
          </div>
        </div>
      </Link>

      <div className="px-3 pb-3">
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
          size="sm"
          fullWidth
        />
      </div>
    </Card>
  );
}
