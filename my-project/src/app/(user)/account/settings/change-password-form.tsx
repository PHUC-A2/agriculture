"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { changePasswordSchema } from "@/validators/auth.schema";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, PasswordInput, useToast } from "@/components/ui";

/**
 * Biểu mẫu đổi mật khẩu khi đang đăng nhập (UC06).
 * Sau khi thành công, server thu hồi mọi phiên và xóa cookie → điều hướng về đăng nhập.
 */
export function ChangePasswordForm() {
  const router = useRouter();
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword, confirmPassword });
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
      const result = await apiRequest<{ message: string; revokedSessions: number }>(
        API_ROUTES.accountPassword,
        { method: "PATCH", body: parsed.data },
      );
      toast({ variant: "success", title: "Đổi mật khẩu thành công", description: result.message });
      router.replace(ROUTES.auth.login);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrors(error.fieldErrors());
        toast({ variant: "error", title: "Đổi mật khẩu thất bại", description: error.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Đổi mật khẩu</CardTitle>
        <CardDescription>
          Vì lý do an toàn, sau khi đổi mật khẩu bạn sẽ được yêu cầu đăng nhập lại trên mọi thiết bị.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="max-w-md space-y-4" onSubmit={handleSubmit} noValidate>
          <PasswordInput
            label="Mật khẩu hiện tại"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            error={errors.currentPassword}
            leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
            autoComplete="current-password"
          />
          <PasswordInput
            label="Mật khẩu mới"
            required
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            error={errors.newPassword}
            hint="Tối thiểu 8 ký tự, gồm chữ và số."
            autoComplete="new-password"
          />
          <PasswordInput
            label="Xác nhận mật khẩu mới"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />

          <Button
            type="submit"
            isLoading={submitting}
            leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            Cập nhật mật khẩu
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
