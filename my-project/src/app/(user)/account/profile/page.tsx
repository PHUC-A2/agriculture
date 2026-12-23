import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserCircle } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { getCurrentUser } from "@/lib/auth";
import { getProfile } from "@/services/auth.service";
import { Skeleton } from "@/components/ui";
import { ProfileForm } from "@/components/user";

export const metadata: Metadata = {
  title: "Hồ sơ cá nhân",
  description: "Cập nhật họ tên, số điện thoại và ảnh đại diện của bạn.",
};

/** T07.2 — Trang hồ sơ cá nhân USER (UC16). */
export default function AccountProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.user.profile)}`);
  }

  const profile = await getProfile(user.id);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <UserCircle className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Hồ sơ cá nhân
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Quản lý thông tin cá nhân dùng để liên hệ và giao hàng.
        </p>
      </div>
      <ProfileForm initial={profile} />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-7 w-44" />
      <Skeleton variant="rounded" className="h-96 w-full" />
    </div>
  );
}
