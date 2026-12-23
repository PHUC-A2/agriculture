"use client";

import { useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import type { AddressDto } from "@/models/address.model";
import { addressSchema } from "@/validators/address.schema";
import { Button, Checkbox, Input } from "@/components/ui";

/** Giá trị biểu mẫu địa chỉ gửi lên API (khớp `addressSchema`). */
export type AddressFormValues = {
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  detailAddress: string;
  isDefault: boolean;
};

export interface AddressFormProps {
  /** Địa chỉ đang sửa; `null` khi thêm mới. */
  initial: AddressDto | null;
  submitting: boolean;
  /** Lỗi validate từ máy chủ (`{ error: { fields } }`). */
  fieldErrors: Record<string, string>;
  onSubmit: (values: AddressFormValues) => void;
  onCancel: () => void;
}

function toValues(initial: AddressDto | null): AddressFormValues {
  return {
    recipientName: initial?.recipientName ?? "",
    phone: initial?.phone ?? "",
    province: initial?.province ?? "",
    district: initial?.district ?? "",
    ward: initial?.ward ?? "",
    detailAddress: initial?.detailAddress ?? "",
    isDefault: initial?.isDefault ?? false,
  };
}

/** Biểu mẫu thêm/sửa địa chỉ giao hàng (T05.3 — UC12). Validate phía client bằng `addressSchema`. */
export function AddressForm({ initial, submitting, fieldErrors, onSubmit, onCancel }: AddressFormProps) {
  const [values, setValues] = useState<AddressFormValues>(() => toValues(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = <K extends keyof AddressFormValues>(key: K, value: AddressFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = addressSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    onSubmit({
      ...values,
      recipientName: values.recipientName.trim(),
      phone: values.phone.trim(),
      province: values.province.trim(),
      district: values.district.trim(),
      ward: values.ward.trim(),
      detailAddress: values.detailAddress.trim(),
    });
  };

  const errorOf = (field: keyof AddressFormValues): string | undefined =>
    errors[field] ?? fieldErrors[field];

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      <Input
        label="Tên người nhận"
        required
        value={values.recipientName}
        onChange={(event) => update("recipientName", event.target.value)}
        error={errorOf("recipientName")}
        placeholder="Ví dụ: Nguyễn Văn A"
        autoComplete="name"
      />
      <Input
        label="Số điện thoại"
        required
        value={values.phone}
        onChange={(event) => update("phone", event.target.value)}
        error={errorOf("phone")}
        placeholder="Ví dụ: 0912345678"
        inputMode="tel"
        autoComplete="tel"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Tỉnh/Thành phố"
          required
          value={values.province}
          onChange={(event) => update("province", event.target.value)}
          error={errorOf("province")}
          placeholder="Ví dụ: Hà Nội"
        />
        <Input
          label="Quận/Huyện"
          hint="Không bắt buộc"
          value={values.district}
          onChange={(event) => update("district", event.target.value)}
          error={errorOf("district")}
          placeholder="Ví dụ: Cầu Giấy"
        />
      </div>
      <Input
        label="Phường/Xã"
        required
        value={values.ward}
        onChange={(event) => update("ward", event.target.value)}
        error={errorOf("ward")}
        placeholder="Ví dụ: Dịch Vọng"
      />
      <Input
        label="Địa chỉ chi tiết"
        required
        value={values.detailAddress}
        onChange={(event) => update("detailAddress", event.target.value)}
        error={errorOf("detailAddress")}
        placeholder="Số nhà, tên đường..."
      />
      <Checkbox
        label="Đặt làm địa chỉ mặc định"
        checked={values.isDefault}
        onChange={(event) => update("isDefault", event.target.checked)}
      />

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={submitting}
          leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
        >
          Hủy
        </Button>
        <Button
          type="submit"
          isLoading={submitting}
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          {initial ? "Lưu thay đổi" : "Thêm địa chỉ"}
        </Button>
      </div>
    </form>
  );
}
