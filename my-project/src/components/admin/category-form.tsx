"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Save, X } from "lucide-react";
import { slugify } from "@/lib/utils";
import { ProductImage } from "@/components/products";
import { Button, Checkbox, Input, Textarea } from "@/components/ui";
import type { AdminCategoryDto } from "@/models/admin.model";

/**
 * Biểu mẫu thêm/sửa danh mục (T08.2 — UC19).
 * Gửi dữ liệu dạng `multipart/form-data` để kèm ảnh danh mục (lưu vật lý trên đĩa).
 */
export interface CategoryFormProps {
  initial: AdminCategoryDto | null;
  submitting: boolean;
  fieldErrors: Record<string, string>;
  onSubmit: (formData: FormData) => void;
  onCancel: () => void;
}

export function CategoryForm({
  initial,
  submitting,
  fieldErrors,
  onSubmit,
  onCancel,
}: CategoryFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  /** Đánh dấu người dùng đã tự sửa slug ⇒ ngừng sinh tự động từ tên. */
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const currentImage = preview ?? initial?.imageUrl ?? null;

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) setSlug(slugify(value));
  };

  const handleSlugChange = (value: string) => {
    setSlug(value);
    setSlugEdited(value.trim().length > 0);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (preview) URL.revokeObjectURL(preview);
    setFile(selected);
    setPreview(selected ? URL.createObjectURL(selected) : null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData();
    formData.set("name", name);
    formData.set("slug", slug);
    formData.set("description", description);
    formData.set("isActive", isActive ? "true" : "false");
    if (file) formData.set("image", file);
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Tên danh mục"
        value={name}
        onChange={(event) => handleNameChange(event.target.value)}
        error={fieldErrors.name}
        placeholder="Ví dụ: Rau củ hữu cơ"
        required
      />

      <Input
        label="Đường dẫn (slug)"
        value={slug}
        onChange={(event) => handleSlugChange(event.target.value)}
        error={fieldErrors.slug}
        hint="Tự động sinh từ tên danh mục; có thể chỉnh lại nếu cần."
        placeholder="rau-cu-huu-co"
      />

      <Textarea
        label="Mô tả"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={fieldErrors.description}
        rows={3}
      />

      <div className="space-y-2">
        <span className="text-sm font-medium text-text-secondary">Ảnh danh mục</span>
        <div className="flex items-center gap-4">
          <ProductImage
            src={currentImage}
            alt={name || "Ảnh danh mục"}
            className="h-20 w-20 rounded-md border border-border"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary">
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            Chọn ảnh
            <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          </label>
        </div>
        {fieldErrors.image ? <p className="text-sm text-error">{fieldErrors.image}</p> : null}
      </div>

      <Checkbox
        label="Đang hoạt động (hiển thị trên cửa hàng)"
        checked={isActive}
        onChange={(event) => setIsActive(event.target.checked)}
      />

      <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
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
          {initial ? "Lưu thay đổi" : "Thêm danh mục"}
        </Button>
      </div>
    </form>
  );
}
