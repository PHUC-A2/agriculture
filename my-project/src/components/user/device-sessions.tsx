"use client";

import { useCallback, useEffect, useState } from "react";
import { Monitor, RotateCcw } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import type { SessionDto } from "@/models/account.model";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from "@/components/ui";

/** Suy ra nhãn thiết bị dễ đọc từ User-Agent (không hiển thị chuỗi thô dài dòng). */
function describeDevice(userAgent: string | null): string {
  if (!userAgent) return "Thiết bị không xác định";
  const ua = userAgent.toLowerCase();

  const browser = ua.includes("edg")
    ? "Microsoft Edge"
    : ua.includes("chrome")
      ? "Google Chrome"
      : ua.includes("firefox")
        ? "Firefox"
        : ua.includes("safari")
          ? "Safari"
          : "Trình duyệt";

  const os = ua.includes("windows")
    ? "Windows"
    : ua.includes("android")
      ? "Android"
      : ua.includes("iphone") || ua.includes("ipad") || ua.includes("ios")
        ? "iOS"
        : ua.includes("mac os") || ua.includes("macintosh")
          ? "macOS"
          : ua.includes("linux")
            ? "Linux"
            : "";

  return os ? `${browser} trên ${os}` : browser;
}

/** T07.3 — Danh sách phiên thiết bị đang hoạt động (không bao giờ lộ token/hash). */
export function DeviceSessions() {
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ sessions: SessionDto[] }>(API_ROUTES.accountSessions);
      setSessions(data.sessions);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách phiên đăng nhập."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Phiên đăng nhập</CardTitle>
        <CardDescription>
          Các thiết bị đang đăng nhập vào tài khoản của bạn. Đổi mật khẩu sẽ đăng xuất khỏi mọi thiết bị.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <Skeleton key={index} variant="rounded" className="h-16 w-full" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Không thể tải danh sách phiên"
            description={error}
            action={
              <Button
                variant="secondary"
                onClick={() => void load()}
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              >
                Thử lại
              </Button>
            }
          />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={<Monitor className="h-7 w-7" aria-hidden="true" />}
            title="Chưa có phiên đăng nhập nào"
            description="Hiện không có thiết bị nào đang đăng nhập vào tài khoản của bạn."
          />
        ) : (
          <ul className="divide-y divide-border-light">
            {sessions.map((session) => (
              <li key={session.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-text-tertiary">
                  <Monitor className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-text-primary">
                      {describeDevice(session.userAgent)}
                    </p>
                    {session.isCurrent && (
                      <Badge variant="primary" size="sm">
                        Thiết bị này
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-text-tertiary">
                    IP: {session.ipAddress ?? "Không xác định"}
                  </p>
                  <p className="mt-0.5 text-xs text-text-tertiary">
                    Đăng nhập: {formatDateTime(session.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
