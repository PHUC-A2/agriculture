import type { Metadata } from "next";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = {
  title: "Tổng quan quản trị",
};

/**
 * Khung trang Dashboard quản trị (T01.5).
 * Số liệu, biểu đồ và thống kê được bổ sung ở T08.
 */
export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-text-primary">Tổng quan quản trị</h2>
        <p className="mt-1 text-sm text-text-tertiary">
          Khung trang quản trị — số liệu kinh doanh sẽ được bổ sung ở task quản trị.
        </p>
      </div>
      <div className="rounded-lg border border-border bg-surface shadow-card">
        <EmptyState
          title="Chưa có dữ liệu"
          description="Bảng điều khiển sẽ hiển thị số liệu sau khi hoàn thiện các chức năng quản trị."
        />
      </div>
    </div>
  );
}
