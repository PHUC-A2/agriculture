"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PackagePlus, RotateCcw, Warehouse } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { INVENTORY_CHANGE_TYPE_LABELS } from "@/constants/statuses";
import { ApiClientError, apiRequest, getErrorMessage } from "@/lib/api-client";
import type { InventoryHistoryDto } from "@/models/admin.model";
import type { AdminProductDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import { formatDateTime } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Pagination,
  Select,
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

const PAGE_SIZE = 10;

const CHANGE_TYPE_OPTIONS = [
  { value: "IMPORT", label: INVENTORY_CHANGE_TYPE_LABELS.IMPORT },
  { value: "ADJUST", label: INVENTORY_CHANGE_TYPE_LABELS.ADJUST },
];

const CHANGE_TYPE_VARIANT: Record<string, "success" | "info" | "warning" | "neutral"> = {
  IMPORT: "success",
  ORDER: "neutral",
  CANCEL: "warning",
  ADJUST: "info",
};

export interface InventoryManagerProps {
  product: AdminProductDto;
  onUpdated: (product: AdminProductDto) => void;
}

/**
 * Quản lý tồn kho (T08.4 — UC20): nhập kho/điều chỉnh và xem lịch sử thay đổi.
 * Mọi thay đổi đều ghi `inventory_histories` và không cho tồn kho âm.
 */
export function InventoryManager({ product, onUpdated }: InventoryManagerProps) {
  const { toast } = useToast();

  const [history, setHistory] = useState<Paginated<InventoryHistoryDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const [changeType, setChangeType] = useState("IMPORT");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      const result = await apiRequest<Paginated<InventoryHistoryDto>>(
        `${API_ROUTES.admin.productInventory(product.id)}?${params.toString()}`,
      );
      setHistory(result);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải lịch sử tồn kho."));
    } finally {
      setIsLoading(false);
    }
  }, [product.id, page]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    try {
      await apiRequest<{ productId: string; stockQuantity: number }>(
        API_ROUTES.admin.productInventory(product.id),
        { method: "POST", body: { changeType, quantity, note } },
      );
      const fresh = await apiRequest<AdminProductDto>(API_ROUTES.admin.product(product.id));
      onUpdated(fresh);
      setQuantity("");
      setNote("");
      toast({ variant: "success", title: "Đã cập nhật tồn kho" });
      setPage(1);
      await loadHistory();
    } catch (err) {
      if (err instanceof ApiClientError) setFieldErrors(err.fieldErrors());
      toast({
        variant: "error",
        title: "Không thể cập nhật tồn kho",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary">
            <Warehouse className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
            Quản lý tồn kho
          </h2>
          <p className="mt-1 text-sm text-text-tertiary">
            Tồn kho hiện tại: <span className="font-medium text-text-primary">{product.stockQuantity} {product.unit}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 grid gap-3 md:grid-cols-3">
        <Select
          label="Loại thay đổi"
          options={CHANGE_TYPE_OPTIONS}
          value={changeType}
          onChange={(event) => setChangeType(event.target.value)}
          error={fieldErrors.changeType}
        />
        <Input
          label={changeType === "IMPORT" ? "Số lượng nhập" : "Chênh lệch (+/−)"}
          type="number"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          error={fieldErrors.quantity}
          hint={changeType === "IMPORT" ? "Phải lớn hơn 0." : "Có thể âm, khác 0."}
        />
        <Input
          label="Ghi chú"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          error={fieldErrors.note}
          placeholder="Ví dụ: Nhập lô hàng tháng 12"
        />
        <div className="md:col-span-3">
          <Button
            type="submit"
            isLoading={submitting}
            leftIcon={<PackagePlus className="h-4 w-4" aria-hidden="true" />}
          >
            Cập nhật tồn kho
          </Button>
        </div>
      </form>

      <div className="mt-6 border-t border-border pt-4">
        <h3 className="text-sm font-semibold text-text-primary">Lịch sử thay đổi</h3>

        {isLoading ? (
          <div className="mt-3 space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" variant="rounded" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Không thể tải lịch sử"
            description={error}
            action={
              <Button
                variant="secondary"
                onClick={() => void loadHistory()}
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              >
                Thử lại
              </Button>
            }
          />
        ) : !history || history.items.length === 0 ? (
          <EmptyState title="Chưa có thay đổi tồn kho nào" />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loại</TableHead>
                  <TableHead>Thay đổi</TableHead>
                  <TableHead>Tồn trước</TableHead>
                  <TableHead>Tồn sau</TableHead>
                  <TableHead>Người thực hiện</TableHead>
                  <TableHead>Thời gian</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Badge variant={CHANGE_TYPE_VARIANT[item.changeType] ?? "neutral"}>
                        {INVENTORY_CHANGE_TYPE_LABELS[item.changeType]}
                      </Badge>
                    </TableCell>
                    <TableCell className={item.quantityChange < 0 ? "text-error" : "text-success"}>
                      {item.quantityChange > 0 ? `+${item.quantityChange}` : item.quantityChange}
                    </TableCell>
                    <TableCell>{item.quantityBefore}</TableCell>
                    <TableCell className="font-medium text-text-primary">{item.quantityAfter}</TableCell>
                    <TableCell>{item.changedByName ?? "Hệ thống"}</TableCell>
                    <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-3 flex justify-end">
              <Pagination
                page={history.pagination.page}
                totalPages={history.pagination.totalPages}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
