import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Đăng ký",
  description: "Tạo tài khoản để mua nông sản địa phương.",
};

/** Trang đăng ký tài khoản USER (T03.1 — UC01). */
export default function RegisterPage() {
  return <RegisterForm />;
}
