"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  showEdges?: boolean;
  className?: string;
}

type PageItem = number | "ellipsis";

function buildPages(
  page: number,
  totalPages: number,
  siblingCount: number,
  showEdges: boolean,
): PageItem[] {
  const start = Math.max(1, page - siblingCount);
  const end = Math.min(totalPages, page + siblingCount);
  const pages: PageItem[] = [];

  if (showEdges && start > 1) {
    pages.push(1);
    if (start > 2) {
      pages.push("ellipsis");
    }
  }

  for (let current = start; current <= end; current += 1) {
    pages.push(current);
  }

  if (showEdges && end < totalPages) {
    if (end < totalPages - 1) {
      pages.push("ellipsis");
    }
    pages.push(totalPages);
  }

  return pages;
}

/** Phân trang danh sách dữ liệu. */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  showEdges = true,
  className,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildPages(page, totalPages, siblingCount, showEdges);
  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  const baseButton =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-border bg-surface px-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <nav aria-label="Phân trang" className={cn("flex items-center gap-1", className)}>
      <button
        type="button"
        aria-label="Trang trước"
        disabled={isFirst}
        onClick={() => onPageChange(page - 1)}
        className={baseButton}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      {pages.map((item, index) => {
        if (item === "ellipsis") {
          return (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="inline-flex h-9 min-w-9 items-center justify-center px-2 text-sm text-text-tertiary"
            >
              …
            </span>
          );
        }

        const isActive = item === page;
        return (
          <button
            key={item}
            type="button"
            aria-label={`Trang ${item}`}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onPageChange(item)}
            className={cn(
              baseButton,
              isActive && "border-primary-600 bg-primary-600 text-white hover:bg-primary-700",
            )}
          >
            {item}
          </button>
        );
      })}

      <button
        type="button"
        aria-label="Trang sau"
        disabled={isLast}
        onClick={() => onPageChange(page + 1)}
        className={baseButton}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
