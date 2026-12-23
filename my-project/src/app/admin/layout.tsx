import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin";

/**
 * Khung layout khu vực quản trị ADMIN (`/admin/*`):
 * sidebar 248px (thu gọn 72px) + thanh tiêu đề + nội dung quản trị.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
