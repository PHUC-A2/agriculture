"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, KeyRound, RotateCcw } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { resetPasswordSchema } from "@/validators/auth.schema";
import { Button, PasswordInput, useToast } from "@/components/ui";

/** Biểu mẫu đặt lại mật khẩu bằng token (UC05). Sau khi thành công không tự đăng nhập. */
export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="flex items-center justify-center gap-2 text-lg font-semibold text-text-primary">
          <AlertTriangle className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Liên kết không hợp lệ
        </h1>
        <p className="text-sm text-text-tertiary">
          Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.
        </p>
        <Link
          href={ROUTES.auth.forgotPassword}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-600 px-4 text-sm font-medium text-white hover:bg-primary-700"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Yêu cầu liên kết mới
        </Link>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = resetPasswordSchema.safeParse({ token, password, confirmPassword });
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
    try {
      const result = await apiRequest<{ message: string }>(API_ROUTES.auth.resetPassword, {
        method: "POST",
        body: parsed.data,
      });
      toast({ variant: "success", title: "Đặt lại mật khẩu thành công", description: result.message });
      router.replace(ROUTES.auth.login);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrors(error.fieldErrors());
        toast({ variant: "error", title: "Đặt lại thất bại", description: error.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
          <KeyRound className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="flex items-center justify-center gap-2 text-lg font-semibold text-text-primary">
          <KeyRound className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Đặt lại mật khẩu
        </h1>
        <p className="text-sm text-text-tertiary">Tạo mật khẩu mới cho tài khoản của bạn.</p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <PasswordInput
          label="Mật khẩu mới"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          placeholder="Tối thiểu 8 ký tự, gồm chữ và số"
          autoComplete="new-password"
        />
        <PasswordInput
          label="Xác nhận mật khẩu"
          required
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={errors.confirmPassword}
          placeholder="Nhập lại mật khẩu mới"
          autoComplete="new-password"
        />

        <Button
          type="submit"
          fullWidth
          isLoading={submitting}
          leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
        >
          Đặt lại mật khẩu
        </Button>
      </form>

      <p className="text-center text-sm text-text-tertiary">
        <Link href={ROUTES.auth.login} className="font-medium text-primary-700 hover:text-primary-800">
          Quay lại đăng nhập
        </Link>
      </p>
    </div>
  );
}
