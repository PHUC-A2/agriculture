import type { ReactNode } from "react";
import { Footer, Header } from "@/components/common";

/**
 * Khung layout công khai: Header (logo – nav – tìm kiếm/giỏ hàng/tài khoản) + Footer.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
