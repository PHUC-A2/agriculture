"use client";

import { useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Images, Trash2, Upload, X } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { apiRequest, apiUpload, getErrorMessage } from "@/lib/api-client";
import type { AdminProductDto } from "@/models/admin.model";
import { ProductImage } from "@/components/products";
import { Button, Card, EmptyState, Modal, useToast } from "@/components/ui";

export interface ProductImageManagerProps {
  product: AdminProductDto;
  onUpdated: (product: AdminProductDto) => void;
}

/**
 * Quản lý bộ ảnh sản phẩm (T08.3 — UC20): thêm, xóa và sắp xếp thứ tự ảnh.
 */
export function ProductImageManager({ product, onUpdated }: ProductImageManagerProps) {
  const { toast } = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleUpload = async () => {
    if (files.length === 0) {
      toast({ variant: "warning", title: "Vui lòng chọn ít nhất một ảnh" });
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      for (const file of files) formData.append("images", file);
      const updated = await apiUpload<AdminProductDto>(API_ROUTES.admin.productImages(product.id), formData);
      onUpdated(updated);
      setFiles([]);
      toast({ variant: "success", title: "Đã thêm ảnh cho sản phẩm" });
    } catch (err) {
      toast({ variant: "error", title: "Không thể tải ảnh lên", description: getErrorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  const reorder = async (ids: string[]) => {
    setBusy(true);
    try {
      const updated = await apiRequest<AdminProductDto>(API_ROUTES.admin.productImages(product.id), {
        method: "PATCH",
        body: { imageIds: ids },
      });
      onUpdated(updated);
    } catch (err) {
      toast({ variant: "error", title: "Không thể sắp xếp ảnh", description: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= product.images.length) return;
    const ids = product.images.map((image) => image.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    await reorder(ids);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const updated = await apiRequest<AdminProductDto>(
        API_ROUTES.admin.productImage(product.id, deleteTarget),
        { method: "DELETE" },
      );
      onUpdated(updated);
      setDeleteTarget(null);
      toast({ variant: "success", title: "Đã xóa ảnh" });
    } catch (err) {
      toast({ variant: "error", title: "Không thể xóa ảnh", description: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary">
            <Images className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
            Bộ ảnh sản phẩm
          </h2>
          <p className="mt-1 text-sm text-text-tertiary">
            Thêm, xóa và sắp xếp thứ tự ảnh hiển thị trong chi tiết sản phẩm.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary">
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          {files.length > 0 ? `Đã chọn ${files.length} ảnh` : "Chọn ảnh"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setFiles(Array.from(event.target.files ?? []))
            }
          />
        </label>
      </div>

      {files.length > 0 && (
        <div className="mt-3">
          <Button
            size="sm"
            isLoading={uploading}
            onClick={() => void handleUpload()}
            leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
          >
            Tải {files.length} ảnh lên
          </Button>
        </div>
      )}

      {product.images.length === 0 ? (
        <EmptyState title="Chưa có ảnh nào" description="Thêm ảnh để khách hàng xem rõ sản phẩm." />
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {product.images.map((image, index) => (
            <li
              key={image.id}
              className="flex items-center gap-3 rounded-md border border-border p-2"
            >
              <ProductImage
                src={image.imageUrl}
                alt={`Ảnh ${index + 1}`}
                className="h-16 w-16 shrink-0 rounded-md border border-border"
              />
              <div className="flex flex-1 flex-col gap-1">
                <span className="text-xs text-text-tertiary">Vị trí {index + 1}</span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={busy || index === 0}
                    aria-label="Di chuyển lên"
                    onClick={() => void move(index, -1)}
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={busy || index === product.images.length - 1}
                    aria-label="Di chuyển xuống"
                    onClick={() => void move(index, 1)}
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    className="text-error hover:bg-error/10 hover:text-error"
                    aria-label="Xóa ảnh"
                    onClick={() => setDeleteTarget(image.id)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={deleteTarget !== null}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
        title="Xóa ảnh sản phẩm"
        description="Bạn có chắc chắn muốn xóa ảnh này không?"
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
              leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
            >
              Xóa ảnh
            </Button>
          </>
        }
      />
    </Card>
  );
}
