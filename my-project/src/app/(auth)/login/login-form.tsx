"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, LogIn, Mail } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { clearGuestCart, readGuestCart } from "@/lib/guest-cart";
import { loginSchema } from "@/validators/auth.schema";
import type { LoginResult } from "@/models/auth.model";
import { Button, Checkbox, Input, PasswordInput, useToast } from "@/components/ui";

/** Chỉ chấp nhận đường dẫn nội bộ (bắt đầu bằng "/" và không phải "//") để tránh open redirect. */
function safeNextPath(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

/**
 * T05.2 — Hợp nhất giỏ Khách (localStorage) vào giỏ Database sau khi đăng nhập.
 * Server luôn kiểm tra lại sản phẩm/số lượng nên chỉ gửi `productId` + `quantity`.
 * Nếu hợp nhất thất bại thì giữ lại giỏ Khách để người dùng không mất sản phẩm đã chọn.
 */
async function mergeGuestCart(): Promise<void> {
  const guestItems = readGuestCart();
  if (guestItems.length === 0) return;
  try {
    await apiRequest(API_ROUTES.cartMerge, {
      method: "POST",
      body: {
        items: guestItems.map((item) => ({ productId: item.productId, quantity: item.quantity })),
      },
    });
    clearGuestCart();
  } catch {
    // Không chặn luồng đăng nhập khi hợp nhất giỏ thất bại.
  }
}

/** Biểu mẫu đăng nhập (UC03). Điều hướng theo vai trò do server trả về (`redirectTo`). */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const nextPath = safeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = loginSchema.safeParse({ email, password, remember });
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
      const result = await apiRequest<LoginResult>(API_ROUTES.auth.login, {
        method: "POST",
        body: parsed.data,
      });

      await mergeGuestCart();

      toast({
        variant: "success",
        title: "Đăng nhập thành công",
        description: `Xin chào ${result.user.fullName}!`,
      });

      const target = nextPath ?? result.redirectTo;
      router.replace(target);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrors(error.fieldErrors());
        toast({ variant: "error", title: "Đăng nhập thất bại", description: error.message });
      } else {
        toast({ variant: "error", title: "Đăng nhập thất bại", description: "Đã xảy ra lỗi. Vui lòng thử lại." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1 text-center">
        <h1 className="flex items-center justify-center gap-2 text-lg font-semibold text-text-primary">
          <LogIn className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
          Đăng nhập
        </h1>
        <p className="text-sm text-text-tertiary">Đăng nhập để tiếp tục mua sắm nông sản địa phương.</p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          placeholder="email@example.com"
          autoComplete="email"
          leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
        />
        <PasswordInput
          label="Mật khẩu"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          placeholder="Nhập mật khẩu"
          autoComplete="current-password"
          leftIcon={<Lock className="h-4 w-4" aria-hidden="true" />}
        />

        <div className="flex items-center justify-between gap-3">
          <Checkbox
            label="Ghi nhớ đăng nhập"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          <Link
            href={ROUTES.auth.forgotPassword}
            className="text-sm font-medium text-primary-700 hover:text-primary-800"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <Button
          type="submit"
          fullWidth
          isLoading={submitting}
          leftIcon={<LogIn className="h-4 w-4" aria-hidden="true" />}
        >
          Đăng nhập
        </Button>
      </form>

      <p className="text-center text-sm text-text-tertiary">
        Chưa có tài khoản?{" "}
        <Link href={ROUTES.auth.register} className="font-medium text-primary-700 hover:text-primary-800">
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}
