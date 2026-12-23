"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Pencil, Plus, RotateCcw, Sparkles, Trash2, X } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import type { AdminAboutPageListItemDto } from "@/models/about.model";
import { ProductImage } from "@/components/products";
import type { Paginated } from "@/types";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from "@/components/ui";

const PAGE_SIZE = 10;

/**
 * T11.3 — Quản lý danh sách bài viết trang Giới thiệu (UC27):
 * tìm kiếm + phân trang + tạo mới/sửa/xóa cả bản nháp lẫn đã xuất bản.
 */
export function AboutManager() {
  const { toast } = useToast();
  const [data, setData] = useState<Paginated<AdminAboutPageListItemDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState<AdminAboutPageListItemDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (keyword.trim()) params.set("keyword", keyword.trim());
      const result = await apiRequest<Paginated<AdminAboutPageListItemDto>>(
        `${API_ROUTES.admin.about}?${params.toString()}`,
      );
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách bài viết Giới thiệu."));
    } finally {
      setIsLoading(false);
    }
  }, [page, keyword]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest<{ deleted: boolean }>(API_ROUTES.admin.aboutItem(deleteTarget.id), {
        method: "DELETE",
      });
      toast({ variant: "success", title: "Đã xóa bài viết" });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể xóa bài viết",
        description: getErrorMessage(err),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
            <Sparkles className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            Quản lý bài viết Giới thiệu
          </h1>
          <p className="mt-1 text-sm text-text-tertiary">
            Đăng nhiều bài giới thiệu, lưu nháp và chỉnh sửa bản đã xuất bản.
          </p>
        </div>
        <Link
          href={ROUTES.admin.aboutNew}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-600 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Thêm bài viết
        </Link>
      </div>

      <Card padding="none">
        <div className="border-b border-border p-4">
          <SearchInput
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setPage(1);
            }}
            onClear={() => {
              setKeyword("");
              setPage(1);
            }}
            placeholder="Tìm theo tiêu đề hoặc đường dẫn..."
            containerClassName="max-w-sm"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" variant="rounded" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Không thể tải danh sách bài viết"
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
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="Chưa có bài viết nào"
            description="Tạo bài giới thiệu đầu tiên để giới thiệu về cửa hàng."
            action={
              <Link
                href={ROUTES.admin.aboutNew}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-600 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-primary-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Thêm bài viết
              </Link>
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bài viết</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Cập nhật</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ProductImage
                          src={item.thumbnail}
                          alt={item.title}
                          className="h-10 w-16 shrink-0 rounded-md border border-border"
                        />
                        <div>
                          <div className="font-medium text-text-primary">{item.title}</div>
                          <div className="text-xs text-text-tertiary">/{item.slug}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={item.status === "PUBLISHED" ? "success" : "warning"} dot>
                        {item.status === "PUBLISHED" ? "Đã xuất bản" : "Bản nháp"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-text-tertiary">
                      {formatDateTime(item.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {item.status === "PUBLISHED" ? (
                          <a
                            href={ROUTES.public.aboutDetail(item.slug)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary"
                          >
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            Xem
                          </a>
                        ) : null}
                        <Link
                          href={ROUTES.admin.aboutEdit(item.id)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          Sửa
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-error hover:bg-error/10 hover:text-error"
                          leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => setDeleteTarget(item)}
                        >
                          Xóa
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between gap-3 border-t border-border p-4">
              <p className="text-sm text-text-tertiary">
                Tổng {data.pagination.totalItems} bài viết
              </p>
              <Pagination
                page={data.pagination.page}
                totalPages={data.pagination.totalPages}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </Card>

      <Modal
        open={deleteTarget !== null}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
        title="Xóa bài viết"
        description="Bạn có chắc chắn muốn xóa bài viết này không? Hành động này không thể hoàn tác."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={deleting}
              onClick={() => void handleDelete()}
              leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
            >
              Xác nhận
            </Button>
          </>
        }
      >
        {deleteTarget ? (
          <p className="text-sm text-text-secondary">
            Bài viết: <span className="font-medium text-text-primary">{deleteTarget.title}</span>
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
