"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  title?: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
}

interface ToastContextValue {
  toast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** Truy cập hàm hiển thị thông báo, bắt buộc nằm trong <ToastProvider>. */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast phải được dùng bên trong <ToastProvider>.");
  }
  return context;
}

const variantConfig: Record<ToastVariant, { icon: LucideIcon; iconClassName: string }> = {
  success: { icon: CheckCircle2, iconClassName: "text-success" },
  error: { icon: XCircle, iconClassName: "text-error" },
  warning: { icon: AlertTriangle, iconClassName: "text-warning" },
  info: { icon: Info, iconClassName: "text-info" },
};

export interface ToastProviderProps {
  children: ReactNode;
}

/** Nhà cung cấp ngữ cảnh hiển thị thông báo nổi. */
export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (options: ToastOptions) => {
      const id = Math.random().toString(36).slice(2);
      const duration = options.duration ?? 4000;
      setToasts((current) => [...current, { ...options, id }]);
      window.setTimeout(() => removeToast(id), duration);
    },
    [removeToast],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const variant = item.variant ?? "info";
            const { icon: Icon, iconClassName } = variantConfig[variant];
            return (
              <motion.div
                key={item.id}
                role="status"
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 32 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="pointer-events-auto flex items-start gap-3 rounded-lg border border-border bg-surface p-4 shadow-elevated"
              >
                <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", iconClassName)} aria-hidden="true" />
                <div className="flex-1 space-y-0.5">
                  {item.title && (
                    <p className="text-sm font-medium text-text-primary">{item.title}</p>
                  )}
                  {item.description && (
                    <p className="text-sm text-text-tertiary">{item.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(item.id)}
                  aria-label="Đóng thông báo"
                  className="rounded-md p-1 text-text-tertiary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
