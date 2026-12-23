"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api-client";
import { MAX_QUANTITY } from "@/lib/guest-cart";
import { formatCurrency } from "@/lib/utils";
import type { CartItemDto } from "@/models/cart.model";
import { Badge, useToast } from "@/components/ui";
import { ProductImage } from "@/components/products/product-image";
import { useCart } from "./cart-context";

export interface CartItemRowProps {
  item: CartItemDto;
  /** Gọi khi người dùng bấm vào tên sản phẩm (dùng để đóng Drawer). */
  onNavigate?: () => void;
}

/** Một dòng sản phẩm trong giỏ — dùng chung cho Cart Drawer và trang `/cart`. */
export function CartItemRow({ item, onNavigate }: CartItemRowProps) {
  const { updateItem, removeItem } = useCart();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const maxQuantity = Math.min(item.stockQuantity, MAX_QUANTITY);

  const runAction = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast({
        variant: "error",
        title: "Không thể cập nhật giỏ hàng",
        description: getErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  };

  const changeQuantity = (next: number) => {
    if (next < 1 || next > maxQuantity || busy) return;
    void runAction(() => updateItem(item.id, next));
  };

  return (
    <div className="flex gap-3 py-3">
      <Link
        href={ROUTES.public.productDetail(item.productSlug)}
        onClick={onNavigate}
        className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <ProductImage
          src={item.thumbnailUrl}
          alt={item.productName}
          className="h-20 w-20 rounded-md"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={ROUTES.public.productDetail(item.productSlug)}
            onClick={onNavigate}
            className="line-clamp-2 text-sm font-medium text-text-primary hover:text-primary-700"
          >
            {item.productName}
          </Link>
          <button
            type="button"
            onClick={() => void runAction(() => removeItem(item.id))}
            disabled={busy}
            aria-label={`Xóa ${item.productName} khỏi giỏ hàng`}
            className="shrink-0 rounded-md p-1 text-text-tertiary transition-colors duration-150 hover:bg-error/10 hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!item.isAvailable && (
          <Badge variant="warning" size="sm">
            Đã ngừng kinh doanh
          </Badge>
        )}

        <p className="text-xs text-text-tertiary">
          {formatCurrency(item.unitPrice)} / {item.unit}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-md border border-border">
            <button
              type="button"
              onClick={() => changeQuantity(item.quantity - 1)}
              disabled={busy || item.quantity <= 1}
              aria-label={`Giảm số lượng ${item.productName}`}
              className="inline-flex h-8 w-8 items-center justify-center text-text-secondary transition-colors duration-150 hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="w-9 text-center text-sm font-medium text-text-primary" aria-live="polite">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => changeQuantity(item.quantity + 1)}
              disabled={busy || item.quantity >= maxQuantity}
              aria-label={`Tăng số lượng ${item.productName}`}
              className="inline-flex h-8 w-8 items-center justify-center text-text-secondary transition-colors duration-150 hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <span className="text-sm font-semibold text-primary-700">
            {formatCurrency(item.subtotal)}
          </span>
        </div>

        {item.quantity >= maxQuantity && maxQuantity > 0 && (
          <p className="text-xs text-warning">Đã đạt số lượng tối đa còn lại trong kho.</p>
        )}
      </div>
    </div>
  );
}
