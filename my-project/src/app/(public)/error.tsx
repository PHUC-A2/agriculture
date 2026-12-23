"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button, EmptyState } from "@/components/ui";

/** Error state dùng chung cho mọi trang công khai (T04 — checklist Loading/Empty/Error). */
export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[PUBLIC_PAGE_ERROR]", error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-page px-4 py-16">
      <div className="rounded-lg border border-border bg-surface shadow-card">
        <EmptyState
          icon={<AlertTriangle className="h-7 w-7" aria-hidden="true" />}
          title="Đã xảy ra lỗi"
          description="Không thể tải nội dung trang này. Vui lòng thử lại sau."
          action={
            <Button
              type="button"
              onClick={reset}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Thử lại
            </Button>
          }
        />
      </div>
    </div>
  );
}
