"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Save, Trash2 } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { apiUpload, ApiClientError, getErrorMessage } from "@/lib/api-client";
import type { AuthUserDto } from "@/models/auth.model";
import {
  AVATAR_ALLOWED_TYPES,
  AVATAR_MAX_BYTES,
  updateProfileSchema,
} from "@/validators/account.schema";
import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  useToast,
} from "@/components/ui";

const MAX_AVATAR_MB = Math.round(AVATAR_MAX_BYTES / (1024 * 1024));

export interface ProfileFormProps {
  /** Thông tin hồ sơ hiện tại nạp từ máy chủ. */
  initial: AuthUserDto;
}

/**
 * T07.2 — Biểu mẫu hồ sơ cá nhân (UC16).
 * Chỉ cho phép đổi họ tên, số điện thoại và ảnh đại diện; email hiển thị chỉ đọc.
 */
export function ProfileForm({ initial }: ProfileFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<AuthUserDto>(initial);
  const [fullName, setFullName] = useState(initial.fullName);
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [avatarError, setAvatarError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  const currentAvatar = previewUrl ?? (removeAvatar ? null : user.avatarUrl);
  const avatarErrorText = avatarError ?? errors.avatar;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (!selected) return;

    if (!(AVATAR_ALLOWED_TYPES as readonly string[]).includes(selected.type)) {
      setAvatarError("Ảnh đại diện phải có định dạng PNG, JPG, WEBP hoặc GIF.");
      return;
    }
    if (selected.size > AVATAR_MAX_BYTES) {
      setAvatarError(`Ảnh đại diện không được vượt quá ${MAX_AVATAR_MB}MB.`);
      return;
    }

    setAvatarError(undefined);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setRemoveAvatar(false);
  };

  const handleRemoveAvatar = () => {
    setFile(null);
    setPreviewUrl(null);
    setRemoveAvatar(true);
    setAvatarError(undefined);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = updateProfileSchema.safeParse({
      fullName,
      phone,
      ...(removeAvatar && !file ? { avatarUrl: "" } : {}),
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const formData = new FormData();
    formData.append("fullName", parsed.data.fullName);
    formData.append("phone", parsed.data.phone ?? "");
    if (file) {
      formData.append("avatar", file);
    } else if (removeAvatar) {
      formData.append("avatarUrl", "");
    }

    setSubmitting(true);
    try {
      const updated = await apiUpload<AuthUserDto>(API_ROUTES.accountProfile, formData, "PATCH");
      setUser(updated);
      setFullName(updated.fullName);
      setPhone(updated.phone ?? "");
      setFile(null);
      setPreviewUrl(null);
      setRemoveAvatar(false);
      toast({
        variant: "success",
        title: "Đã lưu hồ sơ",
        description: "Thông tin cá nhân của bạn đã được cập nhật.",
      });
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) setErrors(error.fieldErrors());
      toast({
        variant: "error",
        title: "Không thể lưu hồ sơ",
        description: getErrorMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hồ sơ cá nhân</CardTitle>
        <CardDescription>
          Cập nhật họ tên, số điện thoại và ảnh đại diện. Email không thể thay đổi.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-6" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar src={currentAvatar} name={fullName || user.fullName} size="xl" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Đổi ảnh
                </Button>
                {currentAvatar && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-error hover:bg-error/10 hover:text-error"
                    leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                    onClick={handleRemoveAvatar}
                  >
                    Xóa ảnh
                  </Button>
                )}
              </div>
              <p className="text-xs text-text-tertiary">
                PNG, JPG, WEBP hoặc GIF, tối đa {MAX_AVATAR_MB}MB.
              </p>
              {avatarErrorText && <p className="text-sm text-error">{avatarErrorText}</p>}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept={AVATAR_ALLOWED_TYPES.join(",")}
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          <div className="grid max-w-xl gap-4">
            <Input
              label="Họ và tên"
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              error={errors.fullName}
              placeholder="Ví dụ: Nguyễn Văn A"
              autoComplete="name"
            />
            <Input
              label="Số điện thoại"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              error={errors.phone}
              hint="Không bắt buộc. Bắt đầu bằng 0 hoặc +84."
              placeholder="Ví dụ: 0912345678"
              inputMode="tel"
              autoComplete="tel"
            />
            <Input
              label="Email"
              value={user.email}
              hint="Email dùng để đăng nhập và không thể thay đổi."
              readOnly
              disabled
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="submit"
              isLoading={submitting}
              leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
            >
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
