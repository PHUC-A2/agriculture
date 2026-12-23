"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";

export interface MotionProviderProps {
  children: ReactNode;
}

/**
 * Nhà cung cấp cấu hình animation toàn cục.
 * `reducedMotion="user"` giúp Framer Motion tự tắt hiệu ứng khi người dùng
 * bật "giảm chuyển động" (prefers-reduced-motion).
 */
export function MotionProvider({ children }: MotionProviderProps) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
