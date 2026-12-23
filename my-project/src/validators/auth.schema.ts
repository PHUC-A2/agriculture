import { z } from "zod";

/**
 * Schema validate cho nhóm chức năng Xác thực & Tài khoản (T03 — UC01–UC06).
 * Toàn bộ thông báo lỗi bằng tiếng Việt, hiển thị trực tiếp trên biểu mẫu.
 */

const EMAIL_MESSAGE = "Email không đúng định dạng.";
const REQUIRED_EMAIL_MESSAGE = "Vui lòng nhập email.";
const REQUIRED_PASSWORD_MESSAGE = "Vui lòng nhập mật khẩu.";

/** Số điện thoại Việt Nam: bắt đầu bằng 0 hoặc +84, theo sau là 9–10 chữ số. */
const PHONE_PATTERN = /^(?:0|\+84)\d{9,10}$/;

/**
 * Chính sách mật khẩu dùng chung cho toàn hệ thống:
 * tối thiểu 8 ký tự, tối đa 100 ký tự, phải có ít nhất 1 chữ cái và 1 chữ số.
 */
export const passwordSchema = z
  .string({ error: REQUIRED_PASSWORD_MESSAGE })
  .min(8, "Mật khẩu phải có tối thiểu 8 ký tự.")
  .max(100, "Mật khẩu không được vượt quá 100 ký tự.")
  .regex(/[A-Za-z]/, "Mật khẩu phải chứa ít nhất 1 chữ cái.")
  .regex(/\d/, "Mật khẩu phải chứa ít nhất 1 chữ số.");

export const emailSchema = z.string().trim().min(1, REQUIRED_EMAIL_MESSAGE).email(EMAIL_MESSAGE);

/** UC01 — Đăng ký tài khoản. */
export const registerSchema = z
  .object({
    fullName: z
      .string({ error: "Vui lòng nhập họ và tên." })
      .trim()
      .min(1, "Vui lòng nhập họ và tên.")
      .max(150, "Họ và tên không được vượt quá 150 ký tự."),
    email: emailSchema,
    phone: z
      .union([
        z.literal(""),
        z
          .string()
          .trim()
          .max(20, "Số điện thoại không được vượt quá 20 ký tự.")
          .regex(PHONE_PATTERN, "Số điện thoại không đúng định dạng."),
      ])
      .optional()
      .transform((value) => (value ? value : undefined)),
    password: passwordSchema,
    confirmPassword: z.string({ error: "Vui lòng xác nhận mật khẩu." }).min(1, "Vui lòng xác nhận mật khẩu."),
  })
  .superRefine((value, ctx) => {
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Mật khẩu xác nhận không khớp.",
      });
    }
  });

/**
 * UC02 — Xác minh email bằng mã OTP 6 chữ số gửi qua SMTP.
 * Liên kết trong email mang sẵn `email` và `token` (chính là mã OTP) để tự động xác minh.
 */
export const verifyEmailSchema = z.object({
  email: emailSchema,
  token: z
    .string({ error: "Vui lòng nhập mã xác minh." })
    .trim()
    .regex(/^\d{6}$/, "Mã xác minh phải gồm 6 chữ số."),
});

/** UC02 — Gửi lại email xác minh. */
export const resendVerificationSchema = z.object({
  email: emailSchema,
});

/** UC03 — Đăng nhập. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ error: REQUIRED_PASSWORD_MESSAGE }).min(1, REQUIRED_PASSWORD_MESSAGE),
  remember: z.boolean().optional(),
});

/** UC05 — Yêu cầu đặt lại mật khẩu (quên mật khẩu). */
export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

/** UC05 — Đặt lại mật khẩu bằng token. */
export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "Thiếu mã đặt lại mật khẩu."),
    password: passwordSchema,
    confirmPassword: z.string({ error: "Vui lòng xác nhận mật khẩu." }).min(1, "Vui lòng xác nhận mật khẩu."),
  })
  .superRefine((value, ctx) => {
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Mật khẩu xác nhận không khớp.",
      });
    }
  });

/** UC06 — Đổi mật khẩu khi đang đăng nhập. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ error: "Vui lòng nhập mật khẩu hiện tại." }).min(1, "Vui lòng nhập mật khẩu hiện tại."),
    newPassword: passwordSchema,
    confirmPassword: z.string({ error: "Vui lòng xác nhận mật khẩu." }).min(1, "Vui lòng xác nhận mật khẩu."),
  })
  .superRefine((value, ctx) => {
    if (value.newPassword !== value.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Mật khẩu xác nhận không khớp.",
      });
    }
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
