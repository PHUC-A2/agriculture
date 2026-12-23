import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";

/**
 * Tiện ích sinh/đối chiếu token dùng cho:
 * - Token xác minh email (T03.1)
 * - Token đặt lại mật khẩu (T03.3)
 * - Mã OTP gửi qua SMTP (pttkht.md mục Quy định: "Sử dụng smtp để gửi email lấy otp")
 *
 * Nguyên tắc bảo mật: Database CHỈ lưu bản băm (SHA-256) của token, không lưu bản rõ.
 */

/** Độ dài (số byte ngẫu nhiên) của token gửi qua liên kết email. */
const DEFAULT_TOKEN_BYTES = 32;

/** Số chữ số của mã OTP. */
export const OTP_LENGTH = 6;

/** Sinh token ngẫu nhiên dạng base64url (an toàn cho URL). */
export function generateRandomToken(bytes: number = DEFAULT_TOKEN_BYTES): string {
  return randomBytes(bytes).toString("base64url");
}

/** Băm token bằng SHA-256 (hex) để lưu vào Database. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/**
 * So sánh hai token theo thời gian hằng (chống timing attack).
 * Trả về false nếu độ dài khác nhau.
 */
export function safeCompare(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, "utf8");
  const bufferB = Buffer.from(b, "utf8");
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

/** Sinh mã OTP gồm toàn chữ số (mặc định 6 chữ số), luôn đủ độ dài nhờ pad đầu. */
export function generateOtp(length: number = OTP_LENGTH): string {
  const max = 10 ** length;
  return String(randomInt(0, max)).padStart(length, "0");
}

/** Sinh mã định danh phiên (session id) dạng UUID v4. */
export function generateSessionId(): string {
  return randomUUID();
}
