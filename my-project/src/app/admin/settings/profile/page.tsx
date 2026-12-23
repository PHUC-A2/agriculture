import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { requireAdminPage } from "@/lib/admin-guard";
import { getCurrentUser } from "@/lib/auth";
import { getProfile } from "@/services/auth.service";
import { Skeleton } from "@/components/ui";
import { ProfileForm } from "@/components/user";

export const metadata: Metadata = {
  title: "Hồ sơ quản trị",
};

/** T10.1 — Hồ sơ quản trị viên (UC24). */
export default function AdminSettingsProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  await requireAdminPage(ROUTES.admin.settingsProfile);

  const user = await getCurrentUser();
  if (!user) {
    redirect(`${ROUTES.auth.login}?next=${encodeURIComponent(ROUTES.admin.settingsProfile)}`);
  }

  const profile = await getProfile(user.id);
  return <ProfileForm initial={profile} />;
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton variant="rounded" className="h-96 w-full" />
    </div>
  );
}
