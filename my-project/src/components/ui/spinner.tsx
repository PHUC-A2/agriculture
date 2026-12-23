import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type SpinnerSize = "sm" | "md" | "lg";

export interface SpinnerProps {
  /** Kích thước vòng xoay. */
  size?: SpinnerSize;
  /** Nhãn trợ năng (aria-label). */
  label?: string;
  className?: string;
}

const sizeClasses: Record<SpinnerSize, string> = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

/** Vòng xoay báo hiệu đang tải. */
export function Spinner({ size = "md", label = "Đang tải", className }: SpinnerProps) {
  return (
    <Loader2
      role="status"
      aria-label={label}
      className={cn("animate-spin text-current", sizeClasses[size], className)}
    />
  );
}
