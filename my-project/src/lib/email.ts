import nodemailer, { type Transporter } from "nodemailer";
import { env, getEnv, getNumberEnv } from "@/lib/env";

/**
 * Email service (SMTP/Nodemailer) — gửi email xác minh tài khoản và khôi phục mật khẩu.
 * Nếu thiếu cấu hình SMTP, hàm sẽ ném lỗi rõ ràng (tiếng Việt) thay vì gây lỗi mơ hồ.
 */

export function isEmailConfigured(): boolean {
  return Boolean(
    getEnv("SMTP_HOST") && getEnv("SMTP_PORT") && getEnv("SMTP_USER") && getEnv("SMTP_PASSWORD"),
  );
}

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!isEmailConfigured()) {
    throw new Error(
      "Chưa cấu hình SMTP. Vui lòng bổ sung SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD trong .env",
    );
  }
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: getEnv("SMTP_HOST"),
    port: getNumberEnv("SMTP_PORT", 587),
    secure: getNumberEnv("SMTP_PORT", 587) === 465,
    auth: {
      user: getEnv("SMTP_USER"),
      pass: getEnv("SMTP_PASSWORD"),
    },
  });
  return cachedTransporter;
}

function getFromAddress(): string {
  return getEnv("SMTP_FROM") ?? "Nông sản địa phương";
}

export type SendMailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendMail(input: SendMailInput): Promise<void> {
  const transporter = getTransporter();
  await transporter.sendMail({
    from: getFromAddress(),
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
}

export async function sendVerificationEmail(input: {
  to: string;
  fullName: string;
  token: string;
}): Promise<void> {
  const verifyUrl = `${env.appUrl}/verify-email?token=${encodeURIComponent(input.token)}`;
  await sendMail({
    to: input.to,
    subject: "Xác minh tài khoản của bạn",
    html: `<p>Xin chào ${input.fullName},</p>
<p>Vui lòng bấm vào liên kết sau để xác minh tài khoản:</p>
<p><a href="${verifyUrl}">Xác minh tài khoản</a></p>
<p>Liên kết có hiệu lực trong 24 giờ.</p>`,
  });
}

export async function sendPasswordResetEmail(input: {
  to: string;
  fullName: string;
  token: string;
}): Promise<void> {
  const resetUrl = `${env.appUrl}/reset-password?token=${encodeURIComponent(input.token)}`;
  await sendMail({
    to: input.to,
    subject: "Đặt lại mật khẩu",
    html: `<p>Xin chào ${input.fullName},</p>
<p>Bạn đã yêu cầu đặt lại mật khẩu. Vui lòng bấm vào liên kết sau:</p>
<p><a href="${resetUrl}">Đặt lại mật khẩu</a></p>
<p>Liên kết có hiệu lực trong 30 phút. Nếu không phải bạn, hãy bỏ qua email này.</p>`,
  });
}
