import type { ReactNode } from "react";
import { Footer, Header } from "@/components/common";
import { AccountSidebar } from "@/components/user";

/**
 * Khung layout khu vực tài khoản USER (`/account/*`, `/checkout`):
 * Header + sidebar tài khoản (drawer trên mobile) + Footer.
 */
export default function UserLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <AccountSidebar>{children}</AccountSidebar>
      <Footer />
    </div>
  );
}
