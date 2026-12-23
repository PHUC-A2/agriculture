import { cn } from "@/lib/utils";

export type AvatarSize = "sm" | "md" | "lg" | "xl";
export type AvatarStatus = "online" | "offline";

export interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: AvatarSize;
  status?: AvatarStatus;
  className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-lg",
};

const statusDotClasses: Record<AvatarSize, string> = {
  sm: "h-2 w-2",
  md: "h-2.5 w-2.5",
  lg: "h-3 w-3",
  xl: "h-3.5 w-3.5",
};

function getInitials(name?: string): string {
  if (!name) {
    return "?";
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/** Ảnh đại diện người dùng, có phương án dự phòng bằng chữ cái đầu. */
export function Avatar({ src, name, size = "md", status, className }: AvatarProps) {
  const accessibilityLabel = name ?? "Ảnh đại diện";

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      {src ? (
        <img
          src={src}
          alt={accessibilityLabel}
          className={cn("rounded-full object-cover", sizeClasses[size])}
        />
      ) : (
        <span
          role="img"
          aria-label={accessibilityLabel}
          className={cn(
            "inline-flex items-center justify-center rounded-full bg-primary-100 font-medium text-primary-700",
            sizeClasses[size],
          )}
        >
          {getInitials(name)}
        </span>
      )}
      {status && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute bottom-0 right-0 rounded-full ring-2 ring-surface",
            statusDotClasses[size],
            status === "online" ? "bg-success" : "bg-text-muted",
          )}
        />
      )}
    </span>
  );
}
