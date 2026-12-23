import { cn } from "@/lib/utils";

export type SkeletonVariant = "text" | "circular" | "rectangular" | "rounded";

export interface SkeletonProps {
  className?: string;
  variant?: SkeletonVariant;
}

const variantClasses: Record<SkeletonVariant, string> = {
  text: "h-4 w-full rounded-sm",
  circular: "h-10 w-10 rounded-full",
  rectangular: "rounded-none",
  rounded: "rounded-md",
};

/** Khối xám nhấp nháy dùng cho trạng thái đang tải. */
export function Skeleton({ className, variant = "text" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse bg-border-light", variantClasses[variant], className)}
    />
  );
}

export interface SkeletonTextProps {
  /** Số dòng chữ giả lập. */
  lines?: number;
  className?: string;
}

/** Nhiều dòng skeleton dùng cho đoạn văn bản đang tải. */
export function SkeletonText({ lines = 3, className }: SkeletonTextProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          className={index === lines - 1 ? "w-3/5" : "w-full"}
        />
      ))}
    </div>
  );
}
