"use client";

import { ShoppingCart } from "lucide-react";
import { Button, useToast } from "@/components/ui";
import type { ButtonSize } from "@/components/ui";

export interface AddToCartButtonProps {
  productName: string;
  inStock: boolean;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

/**
 * Nút "Thêm vào giỏ hàng" dùng chung cho Product Card và trang chi tiết.
 * Nghiệp vụ giỏ hàng được hoàn thiện ở T05; hiện tại nút bị vô hiệu hóa khi hết hàng.
 */
export function AddToCartButton({
  productName,
  inStock,
  size = "md",
  fullWidth = false,
  className,
}: AddToCartButtonProps) {
  const { toast } = useToast();

  return (
    <Button
      type="button"
      variant="primary"
      size={size}
      fullWidth={fullWidth}
      disabled={!inStock}
      className={className}
      leftIcon={<ShoppingCart className="h-4 w-4" aria-hidden="true" />}
      aria-label={inStock ? `Thêm ${productName} vào giỏ hàng` : `${productName} đã hết hàng`}
      onClick={() =>
        toast({
          variant: "info",
          title: "Sắp ra mắt",
          description: `Chức năng thêm "${productName}" vào giỏ hàng sẽ được hoàn thiện ở bước tiếp theo.`,
        })
      }
    >
      {inStock ? "Thêm vào giỏ" : "Hết hàng"}
    </Button>
  );
}
