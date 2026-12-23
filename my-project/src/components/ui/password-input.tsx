"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input, type InputProps } from "./input";

/** `rightIcon`/`type` do component tự quản lý nên không nhận từ bên ngoài. */
export type PasswordInputProps = Omit<InputProps, "type" | "rightIcon">;

/**
 * Ô nhập mật khẩu kèm nút hiện/ẩn.
 *
 * Mặc định ẩn ký tự; người dùng có thể bấm biểu tượng con mắt để kiểm tra lại
 * nội dung đã gõ, giúp giảm lỗi nhập sai. Nút có `aria-label`/`aria-pressed` để
 * trình đọc màn hình đọc đúng trạng thái (WCAG 2.1 AA).
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { disabled, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <Input
      ref={ref}
      type={visible ? "text" : "password"}
      disabled={disabled}
      rightIcon={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={visible}
          title={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className="inline-flex h-6 w-6 items-center justify-center rounded text-text-tertiary transition-colors duration-150 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
      }
      {...props}
    />
  );
});
