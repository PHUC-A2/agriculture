import type { Metadata } from "next";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = {
  title: "Tài khoản",
};

/**
 * Khung trang tổng quan tài khoản USER (T01.5).
 * Thông tin hồ sơ, đơn hàng và địa chỉ được bổ sung ở T07.
 */
export default function AccountPage() {
  return (
    <div className="rounded-lg border border-border bg-surface shadow-card">
      <EmptyState
        title="Khu vực tài khoản"
        description="Thông tin hồ sơ, đơn hàng và sổ địa chỉ sẽ được hiển thị tại đây."
      />
    </div>
  );
}
