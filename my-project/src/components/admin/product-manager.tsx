"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Package, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { PRODUCT_STATUS_LABELS } from "@/constants/statuses";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import type { AdminCategoryDto, AdminProductListItemDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import { ProductImage } from "@/components/products";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from "@/components/ui";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  ...Object.entries(PRODUCT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

/**
 * Quản lý sản phẩm (T08.3 — UC20): danh sách + tìm kiếm/lọc/phân trang + xóa.
 * Thêm/sửa sản phẩm điều hướng sang trang riêng để xử lý ảnh và tồn kho.
 */
export function ProductManager() {
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<Paginated<AdminProductListItemDto> | null>(null);
  const [categories, setCategories] = useState<AdminCategoryDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState<AdminProductListItemDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    apiRequest<Paginated<AdminCategoryDto>>(`${API_ROUTES.admin.categories}?pageSize=60`)
      .then((result) => setCategories(result.items))
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (categoryId) params.set("categoryId", categoryId);
      if (status) params.set("status", status);
      const result = await apiRequest<Paginated<AdminProductListItemDto>>(
        `${API_ROUTES.admin.products}?${params.toString()}`,
      );
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách sản phẩm."));
    } finally {
      setIsLoading(false);
    }
  }, [page, keyword, categoryId, status]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await apiRequest<{ deactivated: boolean }>(
        API_ROUTES.admin.product(deleteTarget.id),
        { method: "DELETE" },
      );
      toast({
        variant: "success",
        title: result.deactivated
          ? "Sản phẩm đã phát sinh giao dịch nên chuyển sang ngừng kinh doanh"
          : "Đã xóa sản phẩm",
      });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể xóa sản phẩm",
        description: getErrorMessage(err),
      });
    } finally {
      setDeleting(false);
    }
  };

  const categoryOptions = [
    { value: "", label: "Tất cả danh mục" },
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
            <Package className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            Quản lý sản phẩm
          </h1>
          <p className="mt-1 text-sm text-text-tertiary">
            Quản lý sản phẩm, hình ảnh, giá bán và tồn kho.
          </p>
        </div>
        <Button
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={() => router.push(`${ROUTES.admin.products}/create`)}
        >
          Thêm sản phẩm
        </Button>
      </div>

      <Card padding="none">
        <div className="grid gap-3 border-b border-border p-4 md:grid-cols-3">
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
            placeholder="Tìm theo tên sản phẩm..."
          />
          <Select
            options={categoryOptions}
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo danh mục"
          />
          <Select
            options={STATUS_OPTIONS}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo trạng thái"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" variant="rounded" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Không thể tải sản phẩm"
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
            title="Chưa có sản phẩm nào"
            description="Thêm sản phẩm đầu tiên để bắt đầu bán hàng."
            action={
              <Button
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                onClick={() => router.push(`${ROUTES.admin.products}/create`)}
              >
                Thêm sản phẩm
              </Button>
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Giá bán</TableHead>
                  <TableHead>Tồn kho</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ProductImage
                          src={product.thumbnailUrl}
                          alt={product.name}
                          className="h-11 w-11 shrink-0 rounded-md border border-border"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-text-primary">{product.name}</div>
                          <div className="text-xs text-text-tertiary">/{product.slug}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{product.category?.name ?? "—"}</TableCell>
                    <TableCell>{formatCurrency(product.price)}</TableCell>
                    <TableCell>
                      {product.stockQuantity} {product.unit}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <StatusBadge code={product.status} kind="product" />
                        {product.isFeatured && (
                          <Badge variant="primary" size="sm">
                            Nổi bật
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<Pencil className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => router.push(`${ROUTES.admin.products}/${product.id}/edit`)}
                        >
                          Sửa
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-error hover:bg-error/10 hover:text-error"
                          leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => setDeleteTarget(product)}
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
                Tổng {data.pagination.totalItems} sản phẩm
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
        title="Xóa sản phẩm"
        description="Bạn có chắc chắn muốn xóa sản phẩm này? Sản phẩm đã phát sinh giao dịch sẽ chỉ được chuyển sang ngừng kinh doanh."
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
