import { ORDER_STATUS_LABELS } from "@/constants/statuses";
import { cn, formatDateTime } from "@/lib/utils";
import type { OrderStatusHistoryDto } from "@/models/order.model";

export interface OrderStatusTimelineProps {
  history: OrderStatusHistoryDto[];
}

/** Dòng thời gian trạng thái đơn hàng (T06.3 — UC15) — hiển thị toàn bộ mốc, không chỉ kết quả cuối. */
export function OrderStatusTimeline({ history }: OrderStatusTimelineProps) {
  if (history.length === 0) {
    return <p className="text-sm text-text-tertiary">Chưa có cập nhật trạng thái cho đơn hàng này.</p>;
  }

  return (
    <ol className="relative space-y-5 border-l border-border pl-5">
      {history.map((entry, index) => {
        const isLatest = index === history.length - 1;
        return (
          <li key={entry.id} className="relative">
            <span
              aria-hidden="true"
              className={cn(
                "absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-surface",
                isLatest ? "bg-primary-600" : "bg-border-strong",
              )}
            />
            <p className="text-sm font-medium text-text-primary">
              {ORDER_STATUS_LABELS[entry.newStatus]}
            </p>
            <p className="text-xs text-text-tertiary">{formatDateTime(entry.createdAt)}</p>
            {entry.note && <p className="mt-0.5 text-sm text-text-secondary">{entry.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}
