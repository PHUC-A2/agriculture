"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Package, RotateCcw, Save, X } from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { PRODUCT_STATUS_LABELS } from "@/constants/statuses";
import { ApiClientError, apiRequest, apiUpload, getErrorMessage } from "@/lib/api-client";
import { slugify } from "@/lib/utils";
import type { AdminCategoryDto, AdminProductDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import { ProductImage } from "@/components/products";
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Textarea,
  useToast,
} from "@/components/ui";
import { InventoryManager } from "./inventory-manager";
import { ProductImageManager } from "./product-image-manager";

const STATUS_OPTIONS = Object.entries(PRODUCT_STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export interface ProductEditorProps {
  /** Có giá trị khi ở chế độ sửa; bỏ trống khi tạo mới. */
  productId?: string;
}

/**
 * Biểu mẫu thêm/sửa sản phẩm (T08.3 — UC20).
 * Chế độ sửa còn có khu vực quản lý ảnh và tồn kho.
 */
export function ProductEditor({ productId }: ProductEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(productId);

  const [product, setProduct] = useState<AdminProductDto | null>(null);
  const [categories, setCategories] = useState<AdminCategoryDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  /** Đánh dấu người dùng đã tự sửa slug ⇒ ngừng sinh tự động từ tên. */
  const [slugEdited, setSlugEdited] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [origin, setOrigin] = useState("");
  const [specifications, setSpecifications] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState<string>("ACTIVE");

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const applyProduct = useCallback((item: AdminProductDto) => {
    setProduct(item);
    setName(item.name);
    setSlug(item.slug);
    setCategoryId(item.categoryId);
    setShortDescription(item.shortDescription ?? "");
    setDescription(item.description ?? "");
    setPrice(String(item.price));
    setUnit(item.unit);
    setStockQuantity(String(item.stockQuantity));
    setOrigin(item.origin ?? "");
    setSpecifications(item.specifications ?? "");
    setIsFeatured(item.isFeatured);
    setStatus(item.status);
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [categoryResult, productResult] = await Promise.all([
        apiRequest<Paginated<AdminCategoryDto>>(`${API_ROUTES.admin.categories}?pageSize=60`),
        productId ? apiRequest<AdminProductDto>(API_ROUTES.admin.product(productId)) : null,
      ]);
      setCategories(categoryResult.items);
      if (productResult) applyProduct(productResult);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải dữ liệu sản phẩm."));
    } finally {
      setIsLoading(false);
    }
  }, [productId, applyProduct]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) setSlug(slugify(value));
  };

  const handleSlugChange = (value: string) => {
    setSlug(value);
    setSlugEdited(value.trim().length > 0);
  };

  const handleThumbnailChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    setThumbnailFile(selected);
    setThumbnailPreview(selected ? URL.createObjectURL(selected) : null);
  };

  const currentThumbnail = thumbnailPreview ?? product?.thumbnailUrl ?? null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});

    const formData = new FormData();
    formData.set("name", name);
    formData.set("slug", slug);
    formData.set("categoryId", categoryId);
    formData.set("shortDescription", shortDescription);
    formData.set("description", description);
    formData.set("price", price);
    formData.set("unit", unit);
    formData.set("stockQuantity", stockQuantity);
    formData.set("origin", origin);
    formData.set("specifications", specifications);
    formData.set("isFeatured", isFeatured ? "true" : "false");
    formData.set("status", status);
    if (thumbnailFile) formData.set("thumbnail", thumbnailFile);
    if (!isEdit) {
      for (const file of galleryFiles) formData.append("gallery", file);
    }

    try {
      if (productId) {
        const updated = await apiUpload<AdminProductDto>(
          API_ROUTES.admin.product(productId),
          formData,
          "PATCH",
        );
        applyProduct(updated);
        setThumbnailFile(null);
        setThumbnailPreview(null);
        toast({ variant: "success", title: "Đã cập nhật sản phẩm" });
      } else {
        await apiUpload<AdminProductDto>(API_ROUTES.admin.products, formData);
        toast({ variant: "success", title: "Đã thêm sản phẩm mới" });
        router.push(ROUTES.admin.products);
      }
    } catch (err) {
      if (err instanceof ApiClientError) setFieldErrors(err.fieldErrors());
      toast({
        variant: "error",
        title: "Không thể lưu sản phẩm",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-7 w-56" />
        <Card>
          <Skeleton className="h-10 w-full" variant="rounded" />
          <Skeleton className="mt-4 h-40 w-full" variant="rounded" />
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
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
      </Card>
    );
  }

  const categoryOptions = categories.map((category) => ({
    value: category.id,
    label: category.name,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => router.push(ROUTES.admin.products)}
            className="mb-1 inline-flex items-center gap-1 text-sm text-text-tertiary transition-colors duration-150 hover:text-primary-600"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại danh sách
          </button>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
            <Package className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            {isEdit ? "Sửa sản phẩm" : "Thêm sản phẩm mới"}
          </h1>
        </div>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Tên sản phẩm"
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              error={fieldErrors.name}
              placeholder="Ví dụ: Gạo ST25 hữu cơ"
              required
            />
            <Input
              label="Đường dẫn (slug)"
              value={slug}
              onChange={(event) => handleSlugChange(event.target.value)}
              error={fieldErrors.slug}
              hint="Tự động sinh từ tên sản phẩm; có thể chỉnh lại nếu cần."
              placeholder="gao-st25-huu-co"
            />
            <Select
              label="Danh mục"
              options={categoryOptions}
              placeholder="Chọn danh mục"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              error={fieldErrors.categoryId}
            />
            <Input
              label="Đơn vị tính"
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              error={fieldErrors.unit}
              placeholder="kg, hộp, túi..."
              required
            />
            <Input
              label="Giá bán (VND)"
              type="number"
              min={1}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              error={fieldErrors.price}
              required
            />
            <Input
              label="Số lượng tồn kho"
              type="number"
              min={0}
              value={stockQuantity}
              onChange={(event) => setStockQuantity(event.target.value)}
              error={fieldErrors.stockQuantity}
            />
            <Input
              label="Xuất xứ"
              value={origin}
              onChange={(event) => setOrigin(event.target.value)}
              error={fieldErrors.origin}
              placeholder="Ví dụ: Sóc Trăng"
            />
            <Select
              label="Trạng thái"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              error={fieldErrors.status}
            />
          </div>

          <Textarea
            label="Mô tả ngắn"
            value={shortDescription}
            onChange={(event) => setShortDescription(event.target.value)}
            error={fieldErrors.shortDescription}
            rows={2}
          />
          <Textarea
            label="Mô tả chi tiết"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            error={fieldErrors.description}
            rows={5}
          />
          <Textarea
            label="Thông số kỹ thuật"
            value={specifications}
            onChange={(event) => setSpecifications(event.target.value)}
            error={fieldErrors.specifications}
            rows={3}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <span className="text-sm font-medium text-text-secondary">Ảnh đại diện</span>
              <div className="flex items-center gap-4">
                <ProductImage
                  src={currentThumbnail}
                  alt={name || "Ảnh sản phẩm"}
                  className="h-20 w-20 rounded-md border border-border"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Chọn ảnh
                  <input type="file" accept="image/*" className="hidden" onChange={handleThumbnailChange} />
                </label>
              </div>
              {fieldErrors.thumbnail ? (
                <p className="text-sm text-error">{fieldErrors.thumbnail}</p>
              ) : null}
            </div>

            {!isEdit && (
              <div className="space-y-2">
                <span className="text-sm font-medium text-text-secondary">Bộ ảnh sản phẩm</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => setGalleryFiles(Array.from(event.target.files ?? []))}
                  className="block w-full text-sm text-text-secondary file:mr-3 file:rounded-md file:border-0 file:bg-surface-secondary file:px-3 file:py-2 file:text-sm file:font-medium file:text-text-primary hover:file:bg-border-light"
                />
                {galleryFiles.length > 0 && (
                  <p className="text-xs text-text-tertiary">
                    Đã chọn {galleryFiles.length} ảnh.
                  </p>
                )}
              </div>
            )}
          </div>

          <Checkbox
            label="Đánh dấu là sản phẩm nổi bật"
            checked={isFeatured}
            onChange={(event) => setIsFeatured(event.target.checked)}
          />

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push(ROUTES.admin.products)}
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
              {isEdit ? "Lưu thay đổi" : "Thêm sản phẩm"}
            </Button>
          </div>
        </form>
      </Card>

      {isEdit && product && (
        <>
          <ProductImageManager product={product} onUpdated={applyProduct} />
          <InventoryManager product={product} onUpdated={applyProduct} />
        </>
      )}
    </div>
  );
}
