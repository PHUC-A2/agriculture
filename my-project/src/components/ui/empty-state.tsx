import type { ReactNode } from "react";
import { PackageOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/** Trạng thái rỗng dùng khi không có dữ liệu để hiển thị. */
export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-secondary text-text-tertiary">
        {icon ?? <PackageOpen className="h-7 w-7" aria-hidden="true" />}
      </div>
      <div className="space-y-1">
        <p className="font-medium text-text-primary">{title}</p>
        {description && <p className="text-sm text-text-tertiary">{description}</p>}
      </div>
      {action}
    </div>
  );
}
