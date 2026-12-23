"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, FolderTree, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { ApiClientError, apiRequest, apiUpload, getErrorMessage } from "@/lib/api-client";
import type { AdminCategoryDto } from "@/models/admin.model";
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
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from "@/components/ui";
import { CategoryForm } from "./category-form";

const PAGE_SIZE = 10;

/**
 * Quản lý danh mục (T08.2 — UC19): danh sách + tìm kiếm + phân trang + thêm/sửa/xóa.
 * Danh mục còn sản phẩm sẽ được chuyển sang ngừng hoạt động thay vì xóa cứng.
 */
export function CategoryManager() {
  const { toast } = useToast();
  const [data, setData] = useState<Paginated<AdminCategoryDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategoryDto | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminCategoryDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (keyword.trim()) params.set("keyword", keyword.trim());
      const result = await apiRequest<Paginated<AdminCategoryDto>>(
        `${API_ROUTES.admin.categories}?${params.toString()}`,
      );
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách danh mục."));
    } finally {
      setIsLoading(false);
    }
  }, [page, keyword]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEdit = (category: AdminCategoryDto) => {
    setEditing(category);
    setFormErrors({});
    setFormOpen(true);
  };

  const closeForm = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (formData: FormData) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      if (editing) {
        await apiUpload<AdminCategoryDto>(API_ROUTES.admin.category(editing.id), formData, "PATCH");
        toast({ variant: "success", title: "Đã cập nhật danh mục" });
      } else {
        await apiUpload<AdminCategoryDto>(API_ROUTES.admin.categories, formData);
        toast({ variant: "success", title: "Đã thêm danh mục mới" });
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (err) {
      if (err instanceof ApiClientError) setFormErrors(err.fieldErrors());
      toast({
        variant: "error",
        title: "Không thể lưu danh mục",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await apiRequest<{ deactivated: boolean }>(
        API_ROUTES.admin.category(deleteTarget.id),
        { method: "DELETE" },
      );
      toast({
        variant: "success",
        title: result.deactivated
          ? "Danh mục còn sản phẩm nên đã chuyển sang ngừng hoạt động"
          : "Đã xóa danh mục",
      });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể xóa danh mục",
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
            <FolderTree className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            Quản lý danh mục
          </h1>
          <p className="mt-1 text-sm text-text-tertiary">
            Quản lý danh mục nông sản, ảnh đại diện và trạng thái hiển thị.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={openCreate}>
          Thêm danh mục
        </Button>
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
            placeholder="Tìm theo tên danh mục..."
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
            title="Không thể tải danh mục"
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
            title="Chưa có danh mục nào"
            description="Thêm danh mục đầu tiên để bắt đầu sắp xếp sản phẩm."
            action={
              <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={openCreate}>
                Thêm danh mục
              </Button>
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên danh mục</TableHead>
                  <TableHead>Số sản phẩm</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <div className="font-medium text-text-primary">{category.name}</div>
                      <div className="text-xs text-text-tertiary">/{category.slug}</div>
                    </TableCell>
                    <TableCell>{category.productCount}</TableCell>
                    <TableCell>
                      <Badge variant={category.isActive ? "success" : "neutral"}>
                        {category.isActive ? "Đang hoạt động" : "Ngừng hoạt động"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<Pencil className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => openEdit(category)}
                        >
                          Sửa
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-error hover:bg-error/10 hover:text-error"
                          leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => setDeleteTarget(category)}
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
                Tổng {data.pagination.totalItems} danh mục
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
        open={formOpen}
        onClose={closeForm}
        title={editing ? "Sửa danh mục" : "Thêm danh mục mới"}
        description="Thông tin danh mục và ảnh đại diện."
        size="lg"
      >
        <CategoryForm
          key={editing?.id ?? "new"}
          initial={editing}
          submitting={submitting}
          fieldErrors={formErrors}
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
        title="Xóa danh mục"
        description={
          deleteTarget && deleteTarget.productCount > 0
            ? "Danh mục này còn sản phẩm nên sẽ được chuyển sang ngừng hoạt động thay vì xóa."
            : "Bạn có chắc chắn muốn xóa danh mục này không?"
        }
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
      />
    </div>
  );
}
