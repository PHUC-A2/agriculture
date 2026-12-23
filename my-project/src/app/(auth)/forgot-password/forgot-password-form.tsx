"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, KeyRound, Mail, MailCheck, RotateCcw } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { forgotPasswordSchema } from "@/validators/auth.schema";
import { Button, Input, useToast } from "@/components/ui";

type ForgotPasswordResult = {
  message: string;
  /** Chỉ có ở môi trường không phải production, phục vụ kiểm thử. */
  resetToken?: string;
};

/** Biểu mẫu quên mật khẩu (UC05). Luôn trả thông báo trung tính, không tiết lộ email có tồn tại. */
export function ForgotPasswordForm() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setErrors({ email: parsed.error.issues[0]?.message ?? "Email không hợp lệ." });
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest<ForgotPasswordResult>(API_ROUTES.auth.forgotPassword, {
        method: "POST",
        body: parsed.data,
      });
      setSent(true);
      setDevResetToken(result.resetToken ?? null);
      toast({ variant: "success", title: "Đã gửi yêu cầu", description: result.message });
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrors(error.fieldErrors());
        toast({ variant: "error", title: "Không thể gửi yêu cầu", description: error.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="space-y-5 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h1 className="flex items-center justify-center gap-2 text-lg font-semibold text-text-primary">
            <MailCheck className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            Kiểm tra hộp thư
          </h1>
          <p className="text-sm text-text-tertiary">
            Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Liên kết có hiệu lực trong 30
            phút.
          </p>
        </div>

        {devResetToken && (
          <div className="rounded-md border border-dashed border-border bg-surface-secondary p-3 text-left text-xs text-text-tertiary">
            <p className="font-medium text-text-secondary">Môi trường phát triển</p>
            <Link
              href={`${ROUTES.auth.resetPassword}?token=${encodeURIComponent(devResetToken)}`}
              className="mt-1 inline-block break-all font-medium text-primary-700 hover:text-primary-800"
            >
              Tiếp tục đặt lại mật khẩu
            </Link>
          </div>
        )}

        <Button
          variant="secondary"
          fullWidth
          onClick={() => setSent(false)}
          leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
        >
          Gửi lại yêu cầu khác
        </Button>
        <Link href={ROUTES.auth.login} className="block text-sm font-medium text-primary-700 hover:text-primary-800">
          Quay lại đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1 text-center">
        <h1 className="flex items-center justify-center gap-2 text-lg font-semibold text-text-primary">
          <KeyRound className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Quên mật khẩu
        </h1>
        <p className="text-sm text-text-tertiary">
          Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu cho bạn.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors({});
          }}
          error={errors.email}
          placeholder="email@example.com"
          autoComplete="email"
          leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
        />

        <Button
          type="submit"
          fullWidth
          isLoading={submitting}
          leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
        >
          Gửi liên kết đặt lại
        </Button>
      </form>

      <p className="text-center text-sm text-text-tertiary">
        Nhớ ra mật khẩu?{" "}
        <Link href={ROUTES.auth.login} className="font-medium text-primary-700 hover:text-primary-800">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
