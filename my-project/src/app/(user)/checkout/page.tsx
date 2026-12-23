import type { Metadata } from "next";
import { CreditCard } from "lucide-react";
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
        <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
          <CreditCard className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Thanh toán
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Kiểm tra thông tin nhận hàng và chọn phương thức thanh toán.
        </p>
      </div>
      <CheckoutView />
    </div>
  );
}
