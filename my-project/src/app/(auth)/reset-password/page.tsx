import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu",
  description: "Đặt lại mật khẩu cho tài khoản của bạn.",
};

function ResetPasswordSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="mx-auto h-12 w-12" variant="circular" />
      <Skeleton className="mx-auto h-5 w-40" />
      <Skeleton className="h-[42px] w-full" variant="rounded" />
      <Skeleton className="h-[42px] w-full" variant="rounded" />
      <Skeleton className="h-10 w-full" variant="rounded" />
    </div>
  );
}

/** Trang đặt lại mật khẩu (T03.3 — UC05). */
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordSkeleton />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
