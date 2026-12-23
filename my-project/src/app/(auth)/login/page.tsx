import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Đăng nhập",
  description: "Đăng nhập vào website nông sản địa phương.",
};

function LoginSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="mx-auto h-5 w-32" />
      <Skeleton className="mx-auto h-4 w-full" />
      <Skeleton className="h-[42px] w-full" variant="rounded" />
      <Skeleton className="h-[42px] w-full" variant="rounded" />
      <Skeleton className="h-10 w-full" variant="rounded" />
    </div>
  );
}

/** Trang đăng nhập (T03.2 — UC03). */
export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}
