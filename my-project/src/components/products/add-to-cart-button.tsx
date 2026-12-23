"use client";

import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { getErrorMessage } from "@/lib/api-client";
import { Button, useToast } from "@/components/ui";
import type { ButtonSize } from "@/components/ui";
import { useCart } from "@/components/cart";

export interface AddToCartProduct {
  id: string;
  name: string;
  slug: string;
  thumbnailUrl: string | null;
  unit: string;
  price: number;
  stockQuantity: number;
  inStock: boolean;
}

export interface AddToCartButtonProps {
  product: AddToCartProduct;
  quantity?: number;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
  /** Mở Cart Drawer ngay sau khi thêm thành công (mặc định bật). */
  openDrawerOnAdd?: boolean;
}

/**
 * Nút "Thêm vào giỏ hàng" dùng chung cho Product Card và trang chi tiết (T05.1 — UC11).
 * Hoạt động cho cả Khách (giỏ localStorage) và người dùng đã đăng nhập (giỏ DB).
 */
export function AddToCartButton({
  product,
  quantity = 1,
  size = "md",
  fullWidth = false,
  className,
  openDrawerOnAdd = true,
}: AddToCartButtonProps) {
  const { toast } = useToast();
  const { addItem, openDrawer } = useCart();
  const [isAdding, setIsAdding] = useState(false);

  const handleClick = async () => {
    setIsAdding(true);
    try {
      await addItem(
        {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          thumbnailUrl: product.thumbnailUrl,
          unit: product.unit,
          unitPrice: product.price,
          stockQuantity: product.stockQuantity,
        },
        quantity,
      );
      toast({
        variant: "success",
        title: "Đã thêm vào giỏ hàng",
        description: `"${product.name}" đã được thêm vào giỏ hàng của bạn.`,
      });
      if (openDrawerOnAdd) {
        openDrawer();
      }
    } catch (error) {
      toast({
        variant: "error",
        title: "Không thể thêm vào giỏ hàng",
        description: getErrorMessage(error),
      });
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <Button
      type="button"
      variant="primary"
      size={size}
      fullWidth={fullWidth}
      disabled={!product.inStock}
      isLoading={isAdding}
      className={className}
      leftIcon={<ShoppingCart className="h-4 w-4" aria-hidden="true" />}
      aria-label={product.inStock ? `Thêm ${product.name} vào giỏ hàng` : `${product.name} đã hết hàng`}
      onClick={() => void handleClick()}
    >
      {product.inStock ? "Thêm vào giỏ" : "Hết hàng"}
    </Button>
  );
}
