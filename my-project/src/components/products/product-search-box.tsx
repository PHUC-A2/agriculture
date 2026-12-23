"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { cn, formatCurrency } from "@/lib/utils";
import type { ProductSummaryDto } from "@/models/catalog.model";
import { SearchInput } from "@/components/ui";
import { ProductImage } from "./product-image";
import { fetchProductSuggestions } from "./product-suggestions";

/** Thời gian chờ trước khi gọi API gợi ý (tránh gọi liên tục khi người dùng đang gõ). */
const DEBOUNCE_MS = 250;

export interface ProductSearchBoxProps {
  className?: string;
  placeholder?: string;
  /** Gọi ngay trước khi điều hướng (dùng để đóng drawer trên di động). */
  onNavigate?: () => void;
}

type SuggestionsState = {
  keyword: string;
  items: ProductSummaryDto[];
  loading: boolean;
};

const EMPTY_SUGGESTIONS: SuggestionsState = { keyword: "", items: [], loading: false };

/**
 * Ô tìm kiếm sản phẩm kèm gợi ý: gõ tới đâu hiển thị sản phẩm khớp tới đó,
 * chọn gợi ý để mở trang chi tiết; nhấn Enter để xem toàn bộ kết quả.
 */
export function ProductSearchBox({ className, placeholder = "Tìm nông sản...", onNavigate }: ProductSearchBoxProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [keyword, setKeyword] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestionsState>(EMPTY_SUGGESTIONS);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmed = keyword.trim();
  // Chỉ hiển thị kết quả khớp với từ khóa hiện tại để tránh nhấp nháy dữ liệu cũ.
  const items = suggestions.keyword === trimmed ? suggestions.items : [];
  const isLoading = trimmed.length > 0 && (suggestions.keyword !== trimmed || suggestions.loading);
  const showPanel = open && trimmed.length > 0;

  useEffect(() => {
    if (trimmed.length === 0) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      setSuggestions({ keyword: trimmed, items: [], loading: true });
      void (async () => {
        try {
          const result = await fetchProductSuggestions(trimmed);
          if (!cancelled) setSuggestions({ keyword: trimmed, items: result, loading: false });
        } catch {
          if (!cancelled) setSuggestions({ keyword: trimmed, items: [], loading: false });
        }
      })();
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const goToProduct = (product: ProductSummaryDto) => {
    setOpen(false);
    setActiveIndex(-1);
    setKeyword(product.name);
    onNavigate?.();
    router.push(ROUTES.public.productDetail(product.slug));
  };

  const submitKeyword = () => {
    setOpen(false);
    setActiveIndex(-1);
    onNavigate?.();
    if (trimmed.length === 0) {
      router.push(ROUTES.public.products);
      return;
    }
    router.push(`${ROUTES.public.products}?keyword=${encodeURIComponent(trimmed)}`);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, items.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, -1));
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const selected = items[activeIndex];
      if (selected) goToProduct(selected);
      else submitKeyword();
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <SearchInput
        value={keyword}
        onChange={(event) => {
          setKeyword(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        onClear={() => {
          setKeyword("");
          setOpen(false);
          setActiveIndex(-1);
        }}
        placeholder={placeholder}
        aria-label="Tìm kiếm sản phẩm"
        role="combobox"
        aria-expanded={showPanel}
        aria-autocomplete="list"
      />

      {showPanel ? (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-border bg-surface shadow-elevated"
        >
          {isLoading ? (
            <p className="flex items-center gap-2 px-3 py-3 text-sm text-text-tertiary">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Đang tìm sản phẩm...
            </p>
          ) : items.length === 0 ? (
            <p className="px-3 py-3 text-sm text-text-tertiary">Không tìm thấy sản phẩm phù hợp.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {items.map((product, index) => (
                <li key={product.id} role="option" aria-selected={index === activeIndex}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => goToProduct(product)}
                    className={cn(
                      "flex w-full items-center gap-3 px-3 py-2 text-left transition-colors duration-150",
                      index === activeIndex ? "bg-surface-secondary" : "hover:bg-surface-secondary",
                    )}
                  >
                    <ProductImage
                      src={product.thumbnailUrl}
                      alt={product.name}
                      className="h-10 w-10 shrink-0 rounded-md border border-border"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-text-primary">{product.name}</span>
                      <span className="block text-xs text-text-tertiary">{formatCurrency(product.price)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
