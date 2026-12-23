"use client";

import { useCallback, useEffect, useState } from "react";
import { MapPin, Pencil, Plus, RotateCcw, Star, Trash2, X } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { ApiClientError, apiRequest, getErrorMessage } from "@/lib/api-client";
import type { AddressDto } from "@/models/address.model";
import { Badge, Button, Card, EmptyState, Modal, Skeleton, useToast } from "@/components/ui";
import { AddressForm, type AddressFormValues } from "./address-form";

/**
 * Sổ địa chỉ giao hàng (T05.3 — UC12).
 * Danh sách + thêm/sửa/xóa + đặt mặc định, luôn có trạng thái Loading/Empty/Error.
 * Chủ sở hữu do máy chủ xác định qua JWT — client không gửi `userId`.
 */
export function AddressBook() {
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<AddressDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AddressDto | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AddressDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ addresses: AddressDto[] }>(API_ROUTES.accountAddresses);
      setAddresses(data.addresses);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải sổ địa chỉ."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEdit = (address: AddressDto) => {
    setEditing(address);
    setFormErrors({});
    setFormOpen(true);
  };

  const closeForm = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (values: AddressFormValues) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      if (editing) {
        await apiRequest<AddressDto>(API_ROUTES.accountAddress(editing.id), {
          method: "PATCH",
          body: values,
        });
        toast({ variant: "success", title: "Đã cập nhật địa chỉ" });
      } else {
        await apiRequest<AddressDto>(API_ROUTES.accountAddresses, { method: "POST", body: values });
        toast({ variant: "success", title: "Đã thêm địa chỉ mới" });
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (err) {
      if (err instanceof ApiClientError) setFormErrors(err.fieldErrors());
      toast({
        variant: "error",
        title: "Không thể lưu địa chỉ",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetDefault = async (address: AddressDto) => {
    setBusyId(address.id);
    try {
      await apiRequest<AddressDto>(API_ROUTES.accountAddress(address.id), {
        method: "PATCH",
        body: {
          recipientName: address.recipientName,
          phone: address.phone,
          province: address.province,
          district: address.district ?? "",
          ward: address.ward,
          detailAddress: address.detailAddress,
          isDefault: true,
        },
      });
      toast({ variant: "success", title: "Đã đặt làm địa chỉ mặc định" });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể đặt mặc định",
        description: getErrorMessage(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest<{ id: string }>(API_ROUTES.accountAddress(deleteTarget.id), {
        method: "DELETE",
      });
      toast({ variant: "success", title: "Đã xóa địa chỉ" });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể xóa địa chỉ",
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
            <MapPin className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            Sổ địa chỉ
          </h1>
          <p className="mt-1 text-sm text-text-tertiary">
            Quản lý địa chỉ nhận hàng để đặt hàng nhanh hơn.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={openCreate}>
          Thêm địa chỉ
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <Card key={index}>
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-3 h-3 w-3/4" />
              <Skeleton className="mt-2 h-3 w-2/3" />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card>
          <EmptyState
            title="Không thể tải sổ địa chỉ"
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
        </Card>
      ) : addresses.length === 0 ? (
        <Card>
          <EmptyState
            icon={<MapPin className="h-7 w-7" aria-hidden="true" />}
            title="Chưa có địa chỉ nào"
            description="Thêm địa chỉ giao hàng đầu tiên để sử dụng khi đặt hàng."
            action={
              <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={openCreate}>
                Thêm địa chỉ
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((address) => (
            <Card key={address.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium text-text-primary">
                    <span className="truncate">{address.recipientName}</span>
                    {address.isDefault && (
                      <Badge variant="primary" size="sm">
                        Mặc định
                      </Badge>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-text-secondary">{address.phone}</p>
                </div>
              </div>

              <p className="mt-2 text-sm text-text-tertiary">{address.fullAddress}</p>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                {!address.isDefault && (
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Star className="h-4 w-4" aria-hidden="true" />}
                    isLoading={busyId === address.id}
                    onClick={() => void handleSetDefault(address)}
                  >
                    Đặt mặc định
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<Pencil className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => openEdit(address)}
                >
                  Sửa
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-error hover:bg-error/10 hover:text-error"
                  leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setDeleteTarget(address)}
                >
                  Xóa
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? "Sửa địa chỉ" : "Thêm địa chỉ mới"}
        description="Thông tin người nhận và địa chỉ giao hàng."
      >
        <AddressForm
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
        title="Xóa địa chỉ"
        description="Bạn có chắc chắn muốn xóa địa chỉ này không?"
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
              Xóa địa chỉ
            </Button>
          </>
        }
      />
    </div>
  );
}
