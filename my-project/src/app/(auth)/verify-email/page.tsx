import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = {
  title: "Xác minh email",
  description: "Xác minh email để hoàn tất đăng ký tài khoản.",
};

function VerifyEmailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="mx-auto h-12 w-12" variant="circular" />
      <Skeleton className="mx-auto h-5 w-40" />
      <Skeleton className="mx-auto h-4 w-full" />
      <Skeleton className="h-[42px] w-full" variant="rounded" />
      <Skeleton className="h-[42px] w-full" variant="rounded" />
      <Skeleton className="h-10 w-full" variant="rounded" />
    </div>
  );
}

/** Trang xác minh email (T03.1 — UC02). */
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<VerifyEmailSkeleton />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
