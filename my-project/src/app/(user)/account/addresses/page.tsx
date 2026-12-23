import type { Metadata } from "next";
import { AddressBook } from "@/components/user";

export const metadata: Metadata = {
  title: "Sổ địa chỉ",
  description: "Quản lý địa chỉ nhận hàng của bạn.",
};

/** T05.3 — Trang sổ địa chỉ giao hàng (UC12). */
export default function AccountAddressesPage() {
  return <AddressBook />;
}
