import type { ReactNode } from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { getCurrentYear } from "@/lib/datetime";

/**
 * Khung layout dùng chung cho các trang xác thực
 * (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`).
 */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const year = await getCurrentYear();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <Link
        href={ROUTES.public.home}
        className="mb-6 flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-white">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-lg font-semibold text-text-primary">Nông sản địa phương</span>
      </Link>

      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-card">{children}</div>

      <p className="mt-6 text-xs text-text-muted">
        © {year} Nông sản địa phương. Bảo lưu mọi quyền.
      </p>
    </div>
  );
}
