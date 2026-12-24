"use client";

import { useState } from "react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { useToast } from "@/components/ui";

/**
 * Đăng xuất dùng chung cho mọi khu vực (Header công khai, Sidebar quản trị...).
 *
 * Luôn gọi `POST /api/auth/logout` để server thu hồi phiên trong CSDL và xóa cookie
 * HttpOnly (`la_access_token`, `la_refresh_token`). Sau khi máy chủ xác nhận, điều hướng
 * bằng `window.location.href` (tải lại toàn trang) thay vì `router.push` — Next.js bảo toàn
 * state/UI cũ giữa các điều hướng kể cả khi trạng thái đăng nhập đổi, nên chỉ tải lại toàn
 * trang mới đảm bảo Header đọc lại phiên và hiển thị trạng thái đã đăng xuất ngay.
 */
export function useLogout() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const logout = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await apiRequest<{ message: string }>(API_ROUTES.auth.logout, { method: "POST" });
    } catch (error) {
      toast({ variant: "error", title: "Đăng xuất thất bại", description: getErrorMessage(error) });
      setLoading(false);
      return;
    }

    toast({ variant: "success", title: "Đã đăng xuất", description: "Hẹn gặp lại bạn!" });
    // Tải lại toàn trang để xóa state phía client và đọc lại phiên đã bị thu hồi.
    window.location.href = ROUTES.public.home;
  };

  return { logout, loading };
}
