import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Đăng nhập",
};

/**
 * Khung trang đăng nhập (T01.5).
 * Biểu mẫu đăng nhập và xử lý xác thực được hoàn thiện ở T03.
 */
export default function LoginPage() {
  return (
    <div className="space-y-2 text-center">
      <h1 className="text-lg font-semibold text-text-primary">Đăng nhập</h1>
      <p className="text-sm text-text-tertiary">Biểu mẫu đăng nhập sẽ được hoàn thiện ở task xác thực.</p>
    </div>
  );
}
