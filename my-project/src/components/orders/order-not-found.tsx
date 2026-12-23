import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { Card, EmptyState } from "@/components/ui";

const SECONDARY_LINK =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border-strong px-4 text-sm font-medium text-text-primary transition-colors duration-150 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";

/** Trạng thái không tìm thấy đơn hàng hoặc đơn không thuộc người dùng hiện tại (BR-13). */
export function OrderNotFound() {
  return (
    <Card>
      <EmptyState
        icon={<FileQuestion className="h-7 w-7" aria-hidden="true" />}
        title="Không tìm thấy đơn hàng"
        description="Đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn."
        action={
          <Link href={ROUTES.user.orders} className={SECONDARY_LINK}>
            Về danh sách đơn hàng
          </Link>
        }
      />
    </Card>
  );
}
