import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout";

export const metadata: Metadata = {
  title: "Thanh toán",
  description: "Xác nhận thông tin nhận hàng và phương thức thanh toán cho đơn hàng của bạn.",
};

/** T05.4 — Trang thanh toán & tạo đơn hàng (UC12). */
export default function CheckoutPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-text-primary">Thanh toán</h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Kiểm tra thông tin nhận hàng và chọn phương thức thanh toán.
        </p>
      </div>
      <CheckoutView />
    </div>
  );
}
