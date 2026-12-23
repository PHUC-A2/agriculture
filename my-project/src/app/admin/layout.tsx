import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin";
import { getCurrentSessionUser } from "@/lib/auth";

/**
 * Khung layout khu vực quản trị ADMIN (`/admin/*`):
 * sidebar 248px (thu gọn 72px) + thanh tiêu đề + nội dung quản trị.
 *
 * `AdminShell` là Client Component dùng `usePathname()` để tô sáng mục menu đang mở;
 * với các route động (`/admin/orders/[id]`, ...) hook này chỉ có giá trị lúc runtime nên
 * được bọc `<Suspense>` để phần khung trang vẫn prerender được (Cache Components).
 * Hồ sơ quản trị viên đang đăng nhập (tên + ảnh đại diện) đọc từ phiên hiện tại.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellFallback />}>
      <AdminShellWithUser>{children}</AdminShellWithUser>
    </Suspense>
  );
}

async function AdminShellWithUser({ children }: { children: ReactNode }) {
  const user = await getCurrentSessionUser();

  return (
    <AdminShell user={user ? { name: user.fullName, avatarUrl: user.avatarUrl } : null}>
      {children}
    </AdminShell>
  );
}

/** Khung chờ khi phần vỏ quản trị (sidebar + tiêu đề) đang tải. */
function AdminShellFallback() {
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-border bg-surface lg:block" />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 h-[70px] border-b border-border bg-surface" />
        <main className="flex-1 p-4 lg:p-6" />
      </div>
    </div>
  );
}
