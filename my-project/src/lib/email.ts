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

/**
 * Địa chỉ gửi (From) hợp lệ cho SMTP.
 * Gmail/SMTP từ chối khi From không chứa email (lỗi `EENVELOPE: Invalid sender`), nên nếu
 * `SMTP_FROM` chỉ là tên hiển thị thì ghép với tài khoản xác thực `SMTP_USER`.
 */
function getFromAddress(): string {
  const configured = getEnv("SMTP_FROM");
  const user = getEnv("SMTP_USER");
  if (configured?.includes("@")) return configured;
  const displayName = configured ?? "Nông sản địa phương";
  return user ? `"${displayName}" <${user}>` : displayName;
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

/**
 * Gửi email xác minh tài khoản qua SMTP.
 * Email chứa cả mã OTP 6 chữ số (pttkht.md mục Quy định: "Sử dụng smtp để gửi email lấy otp")
 * và liên kết xác minh (UC02).
 */
export async function sendVerificationEmail(input: {
  to: string;
  fullName: string;
  code: string;
  email: string;
}): Promise<void> {
  const verifyUrl = `${env.appUrl}/verify-email?email=${encodeURIComponent(input.email)}&token=${encodeURIComponent(input.code)}`;
  await sendMail({
    to: input.to,
    subject: "Mã xác minh tài khoản của bạn",
    html: `<p>Xin chào ${input.fullName},</p>
<p>Mã xác minh (OTP) tài khoản của bạn là:</p>
<p style="font-size:24px;font-weight:700;letter-spacing:4px">${input.code}</p>
<p>Hoặc bấm vào liên kết sau để xác minh tài khoản:</p>
<p><a href="${verifyUrl}">Xác minh tài khoản</a></p>
<p>Mã và liên kết có hiệu lực trong 24 giờ.</p>`,
    text: `Mã xác minh (OTP) tài khoản của bạn là: ${input.code}. Hoặc mở liên kết: ${verifyUrl} (hiệu lực 24 giờ).`,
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


