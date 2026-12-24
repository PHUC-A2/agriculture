"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Phone, User, UserPlus } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { registerSchema } from "@/validators/auth.schema";
import type { RegisterResult } from "@/models/auth.model";
import { Button, Input, PasswordInput, useToast } from "@/components/ui";

type FormValues = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
};

const INITIAL_VALUES: FormValues = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

/** Biểu mẫu đăng ký tài khoản USER (UC01). Không gửi `role` từ client — vai trò do server quyết định. */
export function RegisterForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest<RegisterResult>(API_ROUTES.auth.register, {
        method: "POST",
        body: parsed.data,
      });

      toast({
        variant: "success",
        title: "Đăng ký thành công",
        description: result.verificationEmailSent
          ? "Vui lòng kiểm tra hộp thư để lấy mã xác minh email."
          : "Tài khoản đã được tạo nhưng chưa gửi được email xác minh. Bạn có thể gửi lại ở bước sau.",
      });

      // Xóa sạch biểu mẫu sau khi đăng ký thành công để lần sau không dính lại dữ liệu cũ.
      setValues(INITIAL_VALUES);
      setErrors({});

      const params = new URLSearchParams({ email: parsed.data.email });
      if (result.verificationToken) {
        params.set("token", result.verificationToken);
      }
      router.push(`${ROUTES.auth.verifyEmail}?${params.toString()}`);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrors(error.fieldErrors());
        toast({ variant: "error", title: "Đăng ký thất bại", description: error.message });
      } else {
        toast({ variant: "error", title: "Đăng ký thất bại", description: "Đã xảy ra lỗi. Vui lòng thử lại." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1 text-center">
        <h1 className="flex items-center justify-center gap-2 text-lg font-semibold text-text-primary">
          <UserPlus className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Tạo tài khoản
        </h1>
        <p className="text-sm text-text-tertiary">Đăng ký để mua nông sản địa phương nhanh chóng hơn.</p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          label="Họ và tên"
          required
          value={values.fullName}
          onChange={(event) => update("fullName", event.target.value)}
          error={errors.fullName}
          placeholder="Nguyễn Văn A"
          autoComplete="name"
          leftIcon={<User className="h-4 w-4" aria-hidden="true" />}
        />
        <Input
          label="Email"
          type="email"
          required
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          error={errors.email}
          placeholder="email@example.com"
          autoComplete="email"
          leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
        />
        <Input
          label="Số điện thoại"
          value={values.phone}
          onChange={(event) => update("phone", event.target.value)}
          error={errors.phone}
          placeholder="0912345678"
          hint="Không bắt buộc."
          autoComplete="tel"
          inputMode="tel"
          leftIcon={<Phone className="h-4 w-4" aria-hidden="true" />}
        />
        <PasswordInput
          label="Mật khẩu"
          required
          value={values.password}
          onChange={(event) => update("password", event.target.value)}
          error={errors.password}
          placeholder="Tối thiểu 8 ký tự, gồm chữ và số"
          autoComplete="new-password"
        />
        <PasswordInput
          label="Xác nhận mật khẩu"
          required
          value={values.confirmPassword}
          onChange={(event) => update("confirmPassword", event.target.value)}
          error={errors.confirmPassword}
          placeholder="Nhập lại mật khẩu"
          autoComplete="new-password"
        />

        <Button
          type="submit"
          fullWidth
          isLoading={submitting}
          leftIcon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
        >
          Đăng ký
        </Button>
      </form>

      <p className="text-center text-sm text-text-tertiary">
        Đã có tài khoản?{" "}
        <Link href={ROUTES.auth.login} className="font-medium text-primary-700 hover:text-primary-800">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
