import Link from "next/link";
import { ORDER_STATUS_LABELS } from "@/constants/statuses";
import { ORDER_STATUS_VALUES } from "@/validators/order.schema";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

export interface OrderStatusFilterProps {
  /** Trạng thái đang lọc; `undefined` = tất cả. */
  current?: string;
}

/**
 * Bộ lọc trạng thái đơn hàng (T06.3 — UC15) bằng liên kết URL,
 * để Server Component truy vấn lại danh sách theo trạng thái.
 */
export function OrderStatusFilter({ current }: OrderStatusFilterProps) {
  const items: { value?: string; label: string }[] = [
    { value: undefined, label: "Tất cả" },
    ...ORDER_STATUS_VALUES.map((value) => ({ value, label: ORDER_STATUS_LABELS[value] })),
  ];

  return (
    <nav aria-label="Lọc đơn hàng theo trạng thái" className="flex flex-wrap gap-2">
      {items.map((item) => {
        const active = (item.value ?? undefined) === (current || undefined);
        const href = item.value
          ? `${ROUTES.user.orders}?status=${item.value}`
          : ROUTES.user.orders;
        return (
          <Link
            key={item.value ?? "all"}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-full border px-3 text-sm transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
              active
                ? "border-primary-600 bg-primary-600 font-medium text-white"
                : "border-border bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
