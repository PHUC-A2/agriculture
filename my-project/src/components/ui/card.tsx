import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type CardVariant = "standard" | "interactive" | "highlighted" | "statistic";
export type CardPadding = "none" | "sm" | "md" | "lg";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
}

const variantClasses: Record<CardVariant, string> = {
  standard: "bg-surface border border-border rounded-lg shadow-card",
  interactive:
    "bg-surface border border-border rounded-lg shadow-card transition-all duration-150 hover:shadow-elevated hover:border-border-hover cursor-pointer",
  highlighted:
    "bg-surface border border-border border-l-4 border-l-primary-500 rounded-lg shadow-card",
  statistic: "bg-surface border border-border rounded-lg shadow-card",
};

const paddingClasses: Record<CardPadding, string> = {
  none: "",
  sm: "p-3",
  md: "p-5",
  lg: "p-6",
};

/** Thẻ nội dung dùng chung. */
export function Card({ variant = "standard", padding = "md", className, ...props }: CardProps) {
  return (
    <div className={cn(variantClasses[variant], paddingClasses[padding], className)} {...props} />
  );
}

export type CardHeaderProps = HTMLAttributes<HTMLDivElement>;

export function CardHeader({ className, ...props }: CardHeaderProps) {
  return <div className={cn("flex flex-col gap-1", className)} {...props} />;
}

export type CardTitleProps = HTMLAttributes<HTMLDivElement>;

export function CardTitle({ className, ...props }: CardTitleProps) {
  return (
    <div className={cn("text-base font-semibold text-text-primary", className)} {...props} />
  );
}

export type CardDescriptionProps = HTMLAttributes<HTMLDivElement>;

export function CardDescription({ className, ...props }: CardDescriptionProps) {
  return <div className={cn("text-sm text-text-tertiary", className)} {...props} />;
}

export type CardContentProps = HTMLAttributes<HTMLDivElement>;

export function CardContent({ className, ...props }: CardContentProps) {
  return <div className={cn("mt-3 text-sm text-text-secondary", className)} {...props} />;
}

export type CardFooterProps = HTMLAttributes<HTMLDivElement>;

export function CardFooter({ className, ...props }: CardFooterProps) {
  return <div className={cn("mt-4 flex items-center gap-2", className)} {...props} />;
}
