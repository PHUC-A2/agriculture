"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProductImageProps {
  /** Đường dẫn ảnh; `null` sẽ hiển thị ảnh thay thế. */
  src: string | null;
  alt: string;
  className?: string;
}

/**
 * Ảnh nông sản có xử lý lỗi tải.
 * Khi ảnh rỗng hoặc tải thất bại, hiển thị khối thay thế giữ đúng tỷ lệ khung.
 */
export function ProductImage({ src, alt, className }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex items-center justify-center bg-surface-secondary text-text-muted",
          className,
        )}
      >
        <ImageOff className="h-8 w-8" aria-hidden="true" />
      </div>
    );
  }

  return (
    // Ảnh lưu URL tĩnh (`/uploads/...`) hoặc URL ngoài nên dùng thẻ img thuần thay vì next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}
