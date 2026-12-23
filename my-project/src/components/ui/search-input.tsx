"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "./input";

export interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void;
  containerClassName?: string;
}

/** Ô tìm kiếm với biểu tượng kính lúp và nút xóa nhanh. */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { onClear, containerClassName, value, placeholder = "Tìm kiếm...", ...props },
  ref,
) {
  const hasValue = value !== undefined && value !== null && String(value).length > 0;

  return (
    <Input
      ref={ref}
      value={value}
      placeholder={placeholder}
      containerClassName={containerClassName}
      leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
      rightIcon={
        hasValue ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Xóa tìm kiếm"
            className={cn(
              "flex items-center justify-center rounded-full p-0.5 text-text-tertiary",
              "transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
            )}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : undefined
      }
      {...props}
    />
  );
});
