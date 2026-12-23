import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Quên mật khẩu",
  description: "Yêu cầu đặt lại mật khẩu tài khoản.",
};

/** Trang quên mật khẩu (T03.3 — UC05). */
export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
