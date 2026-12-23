"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type DrawerSide = "left" | "right";
export type DrawerWidth = "sm" | "md" | "lg";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  side?: DrawerSide;
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: DrawerWidth;
  className?: string;
}

const widthClasses: Record<DrawerWidth, string> = {
  sm: "max-w-xs",
  md: "max-w-sm",
  lg: "max-w-md",
};

const panelVariants: Record<
  DrawerSide,
  { initial: { x: string }; animate: { x: number }; exit: { x: string } }
> = {
  right: { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } },
  left: { initial: { x: "-100%" }, animate: { x: 0 }, exit: { x: "-100%" } },
};

/** Ngăn kéo trượt từ cạnh màn hình. */
export function Drawer({
  open,
  onClose,
  side = "right",
  title,
  children,
  footer,
  width = "md",
  className,
}: DrawerProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const variants = panelVariants[side];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            className="absolute inset-0 bg-text-primary/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={cn(
              "absolute inset-y-0 flex w-full flex-col bg-surface shadow-elevated",
              side === "right" ? "right-0" : "left-0",
              widthClasses[width],
              className,
            )}
            initial={variants.initial}
            animate={variants.animate}
            exit={variants.exit}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between gap-4 border-b border-border p-5">
              {title ? (
                <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="rounded-md p-1 text-text-tertiary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {children && (
              <div className="flex-1 overflow-y-auto p-5 text-sm text-text-secondary">
                {children}
              </div>
            )}
            {footer && (
              <div className="flex items-center justify-end gap-2 border-t border-border p-5">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
