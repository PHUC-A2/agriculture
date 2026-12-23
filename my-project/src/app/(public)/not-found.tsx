import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { EmptyState } from "@/components/ui";

/** 404 dùng chung cho khu vực công khai (danh mục/sản phẩm không tồn tại hoặc ngừng hoạt động). */
export default function PublicNotFound() {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-16">
      <div className="rounded-lg border border-border bg-surface shadow-card">
        <EmptyState
          icon={<PackageSearch className="h-7 w-7" aria-hidden="true" />}
          title="Không tìm thấy nội dung"
          description="Trang hoặc sản phẩm bạn tìm không tồn tại, đã ngừng hiển thị hoặc đường dẫn không đúng."
          action={
            <Link
              href={ROUTES.public.home}
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary-600 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
            >
              Về trang chủ
            </Link>
          }
        />
      </div>
    </div>
  );
}
