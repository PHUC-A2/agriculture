"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Mail, MailCheck, RotateCcw, ShieldCheck } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { verifyEmailSchema } from "@/validators/auth.schema";
import { Button, Input, Spinner, useToast } from "@/components/ui";

const RESEND_COOLDOWN_SECONDS = 60;
/** Trễ trước khi tự động xác minh khi mở liên kết email (tránh xác minh/nhảy trang quá nhanh). */
const AUTO_VERIFY_DELAY_MS = 2000;
/** Trễ trước khi chuyển sang trang đăng nhập để kịp đọc thông báo thành công. */
const REDIRECT_DELAY_MS = 2000;

/**
 * Biểu mẫu xác minh email bằng mã OTP 6 chữ số (UC02).
 * Hỗ trợ tự động xác minh khi mở liên kết trong email (`?email=...&token=...`).
 */
export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const initialEmail = searchParams.get("email") ?? "";
  const initialToken = searchParams.get("token") ?? "";
  const isAutoVerifyLink = /^\d{6}$/.test(initialToken);

  const [email, setEmail] = useState(initialEmail);
  const [token, setToken] = useState(isAutoVerifyLink ? initialToken : "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [autoVerifying, setAutoVerifying] = useState(Boolean(initialEmail && isAutoVerifyLink));
  const autoVerifiedRef = useRef(false);

  // Gọi API xác minh và trả kết quả cho caller tự cập nhật state — nhờ đó gọi an toàn
  // trong effect tự động xác minh khi mở liên kết email mà không gây cascading render.
  const submitVerification = useCallback(
    async (
      values: { email: string; token: string },
    ): Promise<{ ok: boolean; fields: Record<string, string> }> => {
      try {
        await apiRequest<{ message: string }>(API_ROUTES.auth.verifyEmail, {
          method: "POST",
          body: values,
        });
        toast({
          variant: "success",
          title: "Xác minh thành công",
          description: "Email đã được xác minh. Bạn có thể đăng nhập ngay bây giờ.",
        });
        // Giữ thông báo thành công một chút rồi mới chuyển sang trang đăng nhập.
        window.setTimeout(() => router.push(ROUTES.auth.login), REDIRECT_DELAY_MS);
        return { ok: true, fields: {} };
      } catch (error) {
        if (error instanceof ApiClientError) {
          toast({ variant: "error", title: "Xác minh thất bại", description: error.message });
          return { ok: false, fields: error.fieldErrors() };
        }
        toast({ variant: "error", title: "Xác minh thất bại", description: "Đã xảy ra lỗi. Vui lòng thử lại." });
        return { ok: false, fields: {} };
      }
    },
    [router, toast],
  );

  useEffect(() => {
    if (autoVerifiedRef.current) return;
    if (!email || !/^\d{6}$/.test(initialToken)) return;
    autoVerifiedRef.current = true;
    // Trễ một chút để người dùng kịp thấy mã đã được điền trước khi hệ thống xác minh.
    const timer = window.setTimeout(() => {
      void submitVerification({ email, token: initialToken }).then(({ ok, fields }) => {
        if (!ok) {
          setErrors(fields);
          setAutoVerifying(false);
        }
      });
    }, AUTO_VERIFY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [email, initialToken, submitVerification]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = verifyEmailSchema.safeParse({ email, token });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    void submitVerification(parsed.data).then(({ fields }) => {
      setErrors(fields);
      setSubmitting(false);
    });
  };

  const handleResend = async () => {
    const parsedEmail = verifyEmailSchema.shape.email.safeParse(email);
    if (!parsedEmail.success) {
      setErrors((current) => ({ ...current, email: parsedEmail.error.issues[0]?.message ?? "Email không hợp lệ." }));
      return;
    }

    setResending(true);
    try {
      const result = await apiRequest<{ message: string }>(API_ROUTES.auth.resendVerification, {
        method: "POST",
        body: { email: parsedEmail.data },
      });
      toast({ variant: "success", title: "Đã gửi lại email", description: result.message });
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      const description = error instanceof ApiClientError ? error.message : "Đã xảy ra lỗi. Vui lòng thử lại.";
      toast({ variant: "error", title: "Gửi lại thất bại", description });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="flex items-center justify-center gap-2 text-lg font-semibold text-text-primary">
          <MailCheck className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Xác minh email
        </h1>
        <p className="text-sm text-text-tertiary">
          Nhập mã xác minh 6 chữ số đã được gửi tới email của bạn. Mã có hiệu lực trong 24 giờ.
        </p>
      </div>

      {autoVerifying && (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-border bg-primary-50 px-4 py-3 text-sm text-primary-700">
          <Spinner size="sm" label="Đang xác minh email" />
          Đang xác minh email, vui lòng đợi trong giây lát...
        </div>
      )}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          label="Email"
          type="email"
          required
          disabled={autoVerifying}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          placeholder="email@example.com"
          autoComplete="email"
          leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
        />
        <Input
          label="Mã xác minh"
          required
          disabled={autoVerifying}
          value={token}
          onChange={(event) => setToken(event.target.value.replace(/\D/g, "").slice(0, 6))}
          error={errors.token}
          placeholder="123456"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="tracking-[0.5em]"
        />

        <Button
          type="submit"
          fullWidth
          isLoading={submitting}
          disabled={autoVerifying}
          leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
        >
          Xác minh
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 text-sm text-text-tertiary">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleResend}
          isLoading={resending}
          disabled={cooldown > 0 || autoVerifying}
          leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
        >
          {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : "Gửi lại email xác minh"}
        </Button>
        <Link href={ROUTES.auth.login} className="font-medium text-primary-700 hover:text-primary-800">
          Quay lại đăng nhập
        </Link>
      </div>
    </div>
  );
}
