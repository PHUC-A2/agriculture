import type { Metadata } from "next";
import { CartView } from "@/components/cart";

export const metadata: Metadata = {
  title: "Giỏ hàng",
  description: "Xem và cập nhật các sản phẩm nông sản trong giỏ hàng trước khi đặt hàng.",
};

/** T05.1 — Trang giỏ hàng (UC11). Trạng thái Loading/Empty/Error nằm trong `<CartView />`. */
export default function CartPage() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Giỏ hàng</h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Kiểm tra sản phẩm và số lượng trước khi tiến hành đặt hàng.
        </p>
      </div>
      <CartView />
    </div>
  );
}
