import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  PRODUCT_STATUS_LABELS,
  USER_STATUS_LABELS,
} from "@/constants/statuses";

export type BadgeVariant = "success" | "warning" | "error" | "info" | "neutral" | "primary";
export type BadgeSize = "sm" | "md";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  /** Hiển thị chấm tròn màu phía trước nội dung. */
  dot?: boolean;
  icon?: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  error: "bg-error/10 text-error",
  info: "bg-info/10 text-info",
  neutral: "bg-surface-secondary text-text-secondary border border-border",
  primary: "bg-primary-50 text-primary-700 border border-primary-200",
};

const dotClasses: Record<BadgeVariant, string> = {
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
  neutral: "bg-text-tertiary",
  primary: "bg-primary-500",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "px-2 py-0 text-[11px] gap-1",
  md: "px-2.5 py-0.5 text-xs gap-1.5",
};

/** Nhãn trạng thái dạng viên. */
export function Badge({
  variant = "neutral",
  size = "md",
  dot = false,
  icon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full font-medium",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClasses[variant])}
        />
      )}
      {icon}
      {children}
    </span>
  );
}

export type StatusBadgeKind = "order" | "payment" | "product" | "user";

export interface StatusBadgeProps {
  code: string;
  kind: StatusBadgeKind;
  className?: string;
}

const LABEL_MAPS: Record<StatusBadgeKind, Record<string, string>> = {
  order: ORDER_STATUS_LABELS,
  payment: PAYMENT_STATUS_LABELS,
  product: PRODUCT_STATUS_LABELS,
  user: USER_STATUS_LABELS,
};

const VARIANT_MAPS: Record<StatusBadgeKind, Record<string, BadgeVariant>> = {
  order: {
    PENDING_CONFIRMATION: "warning",
    CONFIRMED: "info",
    PROCESSING: "info",
    SHIPPING: "primary",
    DELIVERED: "success",
    CANCELLED: "error",
    DELIVERY_FAILED: "error",
  },
  payment: {
    PENDING: "warning",
    PAID: "success",
    FAILED: "error",
    REFUNDED: "neutral",
  },
  product: {
    ACTIVE: "success",
    INACTIVE: "neutral",
  },
  user: {
    ACTIVE: "success",
    LOCKED: "error",
  },
};

/** Nhãn trạng thái nghiệp vụ — tra nhãn tiếng Việt theo loại và mã trạng thái. */
export function StatusBadge({ code, kind, className }: StatusBadgeProps) {
  const label = LABEL_MAPS[kind][code];
  const variant = VARIANT_MAPS[kind][code];

  if (!label) {
    return (
      <Badge variant="neutral" className={className}>
        {code}
      </Badge>
    );
  }

  return (
    <Badge variant={variant ?? "neutral"} className={className}>
      {label}
    </Badge>
  );
}
