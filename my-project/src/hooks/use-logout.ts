"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { useToast } from "@/components/ui";

/**
 * Đăng xuất dùng chung cho mọi khu vực (Header công khai, Sidebar quản trị...).
 *
 * Luôn gọi `POST /api/auth/logout` để server thu hồi phiên trong CSDL và xóa cookie
 * HttpOnly (`la_access_token`, `la_refresh_token`). Chỉ điều hướng về trang chủ khi
 * máy chủ xác nhận thành công, tránh trường hợp cookie còn sót lại gây "vẫn còn phiên".
 */
export function useLogout() {
  const router = useRouter();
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
    router.replace(ROUTES.public.home);
    router.refresh();
  };

  return { logout, loading };
}
