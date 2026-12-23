import { io } from "next/cache";
import { ServiceError } from "@/lib/service-error";
import { slugify } from "@/lib/utils";
import type {
  AdminProductDto,
  AdminProductImageDto,
  AdminProductListItemDto,
} from "@/models/admin.model";
import type { ProductCategoryDto } from "@/models/catalog.model";
import type { Paginated } from "@/types";
import { findCategoryById } from "@/repositories/category.repository";
import { adjustInventoryTransaction } from "@/repositories/inventory.repository";
import {
  countProductImages,
  createProduct,
  createProductImages,
  deleteProductImage,
  deleteProductWithImages,
  findAdminProductById,
  findProductBySlugAnyStatus,
  findProductImageById,
  listProductsAdmin,
  reorderProductImages,
  setProductStatus,
  updateProduct,
  type AdminProductRecord,
} from "@/repositories/product.repository";
import { countOrderItemsByProduct } from "@/repositories/product.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import {
  deleteImageFile,
  uploadImageFile,
  uploadImageFiles,
  type ImageUploadInput,
} from "@/services/admin-media.service";
import type { ProductInput, ProductListQueryInput } from "@/validators/product.schema";

/**
 * Service nghiệp vụ quản lý sản phẩm & hình ảnh (T08.3 — UC20).
 * - Giá > 0, tồn kho không âm, slug duy nhất (sinh an toàn khi bỏ trống).
 * - Mọi thay đổi tồn kho đều ghi `inventory_histories`.
 * - Sản phẩm đã phát sinh giao dịch thì không xóa cứng → chuyển `status = INACTIVE`.
 * - Ảnh lưu vật lý trong `public/uploads/products`; xóa/thay ảnh phải dọn cả tệp trên đĩa.
 */

const PRODUCT_IMAGE_FOLDER = "products";
const PRODUCT_FALLBACK_SLUG = "san-pham";

export type AdminProductFiles = {
  thumbnail?: ImageUploadInput;
  gallery?: ImageUploadInput[];
};

function toProductCategoryDto(
  category: { id: string; name: string; slug: string } | null,
): ProductCategoryDto | null {
  if (!category) return null;
  return { id: category.id, name: category.name, slug: category.slug };
}

function toImageDto(image: { id: string; imageUrl: string; sortOrder: number }): AdminProductImageDto {
  return { id: image.id, imageUrl: image.imageUrl, sortOrder: image.sortOrder };
}

function toAdminProductDto(product: AdminProductRecord): AdminProductDto {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    category: toProductCategoryDto(product.category),
    shortDescription: product.shortDescription,
    description: product.description,
    price: Number(product.price),
    unit: product.unit,
    stockQuantity: product.stockQuantity,
    origin: product.origin,
    specifications: product.specifications,
    thumbnailUrl: product.thumbnailUrl,
    isFeatured: product.isFeatured,
    status: product.status,
    images: product.images.map(toImageDto),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

function toAdminProductListItemDto(product: AdminProductRecord): AdminProductListItemDto {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    thumbnailUrl: product.thumbnailUrl,
    price: Number(product.price),
    unit: product.unit,
    stockQuantity: product.stockQuantity,
    status: product.status,
    isFeatured: product.isFeatured,
    category: toProductCategoryDto(product.category),
    updatedAt: product.updatedAt.toISOString(),
  };
}

/** Lấy sản phẩm đầy đủ theo ID hoặc ném 404. */
async function requireProductRecord(id: string): Promise<AdminProductRecord> {
  const product = await findAdminProductById(id);
  if (!product) {
    throw new ServiceError("Không tìm thấy sản phẩm.", 404);
  }
  return product;
}

async function assertCategoryExists(categoryId: string): Promise<void> {
  const category = await findCategoryById(categoryId);
  if (!category) {
    throw new ServiceError("Danh mục được chọn không tồn tại.", 422, [
      { field: "categoryId", message: "Danh mục được chọn không tồn tại." },
    ]);
  }
}

/** Xác định slug duy nhất cho sản phẩm (sinh an toàn từ tên khi bỏ trống). */
async function resolveProductSlug(name: string, provided?: string, excludeId?: string): Promise<string> {
  if (provided) {
    const existing = await findProductBySlugAnyStatus(provided);
    if (existing && existing.id !== excludeId) {
      throw new ServiceError("Đường dẫn (slug) đã tồn tại.", 409, [
        { field: "slug", message: "Đường dẫn (slug) đã tồn tại." },
      ]);
    }
    return provided;
  }

  const base = slugify(name) || PRODUCT_FALLBACK_SLUG;
  let candidate = base;
  let counter = 2;
  for (;;) {
    const existing = await findProductBySlugAnyStatus(candidate);
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

/** T08.3 — Danh sách sản phẩm cho quản trị (tìm kiếm/lọc/phân trang). */
export async function listAdminProducts(
  query: ProductListQueryInput,
): Promise<Paginated<AdminProductListItemDto>> {
  await io();
  const { items, total } = await listProductsAdmin({
    keyword: query.keyword,
    categoryId: query.categoryId,
    status: query.status,
    sort: query.sort ?? "newest",
    page: query.page,
    pageSize: query.pageSize,
  });

  return {
    items: items.map(toAdminProductListItemDto),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

/** T08.3 — Chi tiết sản phẩm cho màn hình sửa. */
export async function getAdminProduct(id: string): Promise<AdminProductDto> {
  await io();
  return toAdminProductDto(await requireProductRecord(id));
}

/** T08.3 — Tạo sản phẩm mới kèm ảnh đại diện/bộ ảnh và ghi lịch sử tồn kho ban đầu. */
export async function createAdminProduct(
  adminId: string,
  input: ProductInput,
  files: AdminProductFiles = {},
): Promise<AdminProductDto> {
  await io();
  await assertCategoryExists(input.categoryId);
  const slug = await resolveProductSlug(input.name, input.slug);
  const thumbnailUrl = files.thumbnail
    ? await uploadImageFile(files.thumbnail, PRODUCT_IMAGE_FOLDER)
    : (input.thumbnailUrl ?? null);

  // Tồn kho khởi tạo được ghi qua `adjustInventoryTransaction` để luôn có lịch sử.
  const created = await createProduct({
    categoryId: input.categoryId,
    name: input.name,
    slug,
    shortDescription: input.shortDescription ?? null,
    description: input.description ?? null,
    price: BigInt(input.price),
    unit: input.unit,
    stockQuantity: 0,
    origin: input.origin ?? null,
    specifications: input.specifications ?? null,
    thumbnailUrl,
    isFeatured: input.isFeatured ?? false,
    status: input.status ?? "ACTIVE",
  });

  if (input.stockQuantity > 0) {
    await adjustInventoryTransaction({
      productId: created.id,
      changeType: "IMPORT",
      quantityChange: input.stockQuantity,
      note: "Tồn kho khởi tạo khi tạo sản phẩm.",
      changedBy: adminId,
    });
  }

  if (files.gallery && files.gallery.length > 0) {
    const urls = await uploadImageFiles(files.gallery, PRODUCT_IMAGE_FOLDER);
    await createProductImages(created.id, urls, 0);
  }

  await createSystemLog({
    userId: adminId,
    action: "CREATE_PRODUCT",
    entityType: "product",
    entityId: created.id,
    description: `Tạo sản phẩm "${created.name}".`,
  });

  return toAdminProductDto(await requireProductRecord(created.id));
}

/** T08.3 — Cập nhật sản phẩm; chênh lệch tồn kho ghi qua lịch sử kho. */
export async function updateAdminProduct(
  adminId: string,
  id: string,
  input: ProductInput,
  files: AdminProductFiles = {},
): Promise<AdminProductDto> {
  await io();
  const existing = await requireProductRecord(id);
  await assertCategoryExists(input.categoryId);
  const slug = await resolveProductSlug(input.name, input.slug, id);
  const thumbnailUrl = files.thumbnail
    ? await uploadImageFile(files.thumbnail, PRODUCT_IMAGE_FOLDER)
    : (input.thumbnailUrl ?? existing.thumbnailUrl);

  await updateProduct(id, {
    categoryId: input.categoryId,
    name: input.name,
    slug,
    shortDescription: input.shortDescription ?? null,
    description: input.description ?? null,
    price: BigInt(input.price),
    unit: input.unit,
    // Tồn kho giữ nguyên ở đây; thay đổi được áp dụng bên dưới để ghi lịch sử.
    stockQuantity: existing.stockQuantity,
    origin: input.origin ?? null,
    specifications: input.specifications ?? null,
    thumbnailUrl,
    isFeatured: input.isFeatured ?? false,
    status: input.status ?? existing.status,
  });

  // Ảnh đại diện cũ bị thay thế ⇒ xóa tệp vật lý.
  if (thumbnailUrl !== existing.thumbnailUrl) {
    await deleteImageFile(existing.thumbnailUrl);
  }

  const delta = input.stockQuantity - existing.stockQuantity;
  if (delta !== 0) {
    await adjustInventoryTransaction({
      productId: id,
      changeType: delta > 0 ? "IMPORT" : "ADJUST",
      quantityChange: delta,
      note: "Cập nhật tồn kho từ trang sản phẩm.",
      changedBy: adminId,
    });
  }

  if (files.gallery && files.gallery.length > 0) {
    const urls = await uploadImageFiles(files.gallery, PRODUCT_IMAGE_FOLDER);
    const startOrder = await countProductImages(id);
    await createProductImages(id, urls, startOrder);
  }

  await createSystemLog({
    userId: adminId,
    action: "UPDATE_PRODUCT",
    entityType: "product",
    entityId: id,
    description: `Cập nhật sản phẩm "${input.name}".`,
  });

  return toAdminProductDto(await requireProductRecord(id));
}

/** T08.3 — Xóa sản phẩm; nếu đã có giao dịch thì chuyển `status = INACTIVE`. */
export async function deleteAdminProduct(
  adminId: string,
  id: string,
): Promise<{ deactivated: boolean }> {
  await io();
  const existing = await requireProductRecord(id);

  const orderItemCount = await countOrderItemsByProduct(id);
  if (orderItemCount > 0) {
    await setProductStatus(id, "INACTIVE");
    await createSystemLog({
      userId: adminId,
      action: "DEACTIVATE_PRODUCT",
      entityType: "product",
      entityId: id,
      description: `Sản phẩm "${existing.name}" đã phát sinh giao dịch nên được chuyển sang ngừng kinh doanh.`,
    });
    return { deactivated: true };
  }

  await deleteProductWithImages(id);

  // Xóa cứng sản phẩm ⇒ dọn toàn bộ tệp ảnh vật lý (ảnh đại diện + bộ ảnh).
  const imageUrls = [existing.thumbnailUrl, ...existing.images.map((image) => image.imageUrl)];
  for (const imageUrl of imageUrls) {
    await deleteImageFile(imageUrl);
  }

  await createSystemLog({
    userId: adminId,
    action: "DELETE_PRODUCT",
    entityType: "product",
    entityId: id,
    description: `Xóa sản phẩm "${existing.name}".`,
  });
  return { deactivated: false };
}

/** T08.3 — Thêm ảnh vào bộ ảnh sản phẩm. */
export async function addAdminProductImages(
  adminId: string,
  productId: string,
  files: ImageUploadInput[],
): Promise<AdminProductDto> {
  await io();
  await requireProductRecord(productId);
  if (files.length === 0) {
    throw new ServiceError("Vui lòng chọn ít nhất một ảnh.", 422, [
      { field: "images", message: "Vui lòng chọn ít nhất một ảnh." },
    ]);
  }

  const urls = await uploadImageFiles(files, PRODUCT_IMAGE_FOLDER);
  const startOrder = await countProductImages(productId);
  await createProductImages(productId, urls, startOrder);

  await createSystemLog({
    userId: adminId,
    action: "ADD_PRODUCT_IMAGES",
    entityType: "product",
    entityId: productId,
    description: `Thêm ${urls.length} ảnh cho sản phẩm.`,
  });

  return toAdminProductDto(await requireProductRecord(productId));
}

/** T08.3 — Xóa một ảnh của sản phẩm. */
export async function deleteAdminProductImage(
  adminId: string,
  productId: string,
  imageId: string,
): Promise<AdminProductDto> {
  await io();
  await requireProductRecord(productId);
  const image = await findProductImageById(imageId);
  if (!image || image.productId !== productId) {
    throw new ServiceError("Không tìm thấy ảnh cần xóa.", 404);
  }

  await deleteProductImage(imageId);
  // Xóa ảnh khỏi CSDL ⇒ xóa luôn tệp vật lý tương ứng.
  await deleteImageFile(image.imageUrl);
  await createSystemLog({
    userId: adminId,
    action: "DELETE_PRODUCT_IMAGE",
    entityType: "product",
    entityId: productId,
    description: "Xóa một ảnh của sản phẩm.",
  });

  return toAdminProductDto(await requireProductRecord(productId));
}

/** T08.3 — Sắp xếp lại thứ tự ảnh sản phẩm theo danh sách id. */
export async function reorderAdminProductImages(
  adminId: string,
  productId: string,
  imageIds: string[],
): Promise<AdminProductDto> {
  await io();
  await requireProductRecord(productId);

  const owned = await Promise.all(imageIds.map((imageId) => findProductImageById(imageId)));
  const invalid = owned.some((image) => !image || image.productId !== productId);
  if (invalid) {
    throw new ServiceError("Danh sách ảnh không hợp lệ.", 422, [
      { field: "imageIds", message: "Danh sách ảnh không hợp lệ." },
    ]);
  }

  await reorderProductImages(productId, imageIds);
  await createSystemLog({
    userId: adminId,
    action: "REORDER_PRODUCT_IMAGES",
    entityType: "product",
    entityId: productId,
    description: "Sắp xếp lại thứ tự ảnh sản phẩm.",
  });

  return toAdminProductDto(await requireProductRecord(productId));
}
