"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ProductImageDto } from "@/models/catalog.model";
import { ProductImage } from "./product-image";

export interface ProductGalleryProps {
  images: ProductImageDto[];
  productName: string;
  /** Ảnh đại diện dùng khi sản phẩm chưa có bộ sưu tập ảnh. */
  thumbnailUrl: string | null;
}

/** Thư viện ảnh sản phẩm: ảnh lớn + dải ảnh nhỏ (T04.3). */
export function ProductGallery({ images, productName, thumbnailUrl }: ProductGalleryProps) {
  const gallery: ProductImageDto[] =
    images.length > 0
      ? images
      : thumbnailUrl
        ? [{ imageUrl: thumbnailUrl, alt: productName }]
        : [];

  const [activeIndex, setActiveIndex] = useState(0);
  const active = gallery[activeIndex] ?? null;

  return (
    <div className="flex flex-col gap-3">
      <ProductImage
        src={active?.imageUrl ?? null}
        alt={active?.alt ?? productName}
        className="aspect-[4/3] w-full rounded-lg border border-border"
      />

      {gallery.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {gallery.map((image, index) => (
            <button
              key={`${image.imageUrl}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Xem ảnh ${index + 1} của ${productName}`}
              aria-current={index === activeIndex ? "true" : undefined}
              className={cn(
                "overflow-hidden rounded-md border transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
                index === activeIndex ? "border-primary-500" : "border-border hover:border-border-strong",
              )}
            >
              <ProductImage src={image.imageUrl} alt={image.alt} className="aspect-square w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
