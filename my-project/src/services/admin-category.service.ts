import type { Category } from "@/generated/prisma/client";
import { io } from "next/cache";
import { ServiceError } from "@/lib/service-error";
import { slugify } from "@/lib/utils";
import type { AdminCategoryDto } from "@/models/admin.model";
import type { Paginated } from "@/types";
import {
  countProductsByCategory,
  createCategory,
  deleteCategory,
  findCategoryById,
  findCategoryByName,
  findCategoryBySlug,
  listCategoriesAdmin,
  setCategoryActive,
  updateCategory,
} from "@/repositories/category.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import { deleteImageFile, uploadImageFile, type ImageUploadInput } from "@/services/admin-media.service";
import type { CategoryInput, CategoryListQueryInput } from "@/validators/category.schema";

/**
 * Service nghiệp vụ quản lý danh mục (T08.2 — UC19).
 * - Tên & slug không trùng; slug sinh an toàn từ tên khi bỏ trống.
 * - Không xóa cứng danh mục đã có sản phẩm → chuyển `isActive = false`.
 * - Ảnh danh mục lưu vật lý trong `public/uploads/categories`; xóa/cập nhật ảnh phải dọn cả tệp trên đĩa.
 * - Ghi nhật ký hệ thống cho mọi thay đổi.
 */

const CATEGORY_IMAGE_FOLDER = "categories";
const CATEGORY_FALLBACK_SLUG = "danh-muc";

function toAdminCategoryDto(category: Category, productCount: number): AdminCategoryDto {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageUrl: category.imageUrl,
    isActive: category.isActive,
    productCount,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

/** Kiểm tra tên danh mục chưa bị dùng bởi danh mục khác (bỏ qua chính nó khi cập nhật). */
async function assertNameAvailable(name: string, excludeId?: string): Promise<void> {
  const existing = await findCategoryByName(name);
  if (existing && existing.id !== excludeId) {
    throw new ServiceError("Tên danh mục đã tồn tại.", 409, [
      { field: "name", message: "Tên danh mục đã tồn tại." },
    ]);
  }
}

/**
 * Xác định slug cuối cùng: dùng slug người dùng nhập (báo lỗi nếu trùng),
 * hoặc sinh an toàn từ tên và thêm hậu tố số khi bị chiếm.
 */
async function resolveSlug(name: string, provided?: string, excludeId?: string): Promise<string> {
  if (provided) {
    const existing = await findCategoryBySlug(provided);
    if (existing && existing.id !== excludeId) {
      throw new ServiceError("Đường dẫn (slug) đã tồn tại.", 409, [
        { field: "slug", message: "Đường dẫn (slug) đã tồn tại." },
      ]);
    }
    return provided;
  }

  const base = slugify(name) || CATEGORY_FALLBACK_SLUG;
  let candidate = base;
  let counter = 2;
  for (;;) {
    const existing = await findCategoryBySlug(candidate);
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

/** T08.2 — Danh sách danh mục kèm số lượng sản phẩm + tìm kiếm + phân trang. */
export async function listAdminCategories(
  query: CategoryListQueryInput,
): Promise<Paginated<AdminCategoryDto>> {
  await io();
  const { items, total } = await listCategoriesAdmin({
    keyword: query.keyword,
    page: query.page,
    pageSize: query.pageSize,
  });

  return {
    items: items.map((item) => toAdminCategoryDto(item, item._count.products)),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

/** T08.2 — Tạo danh mục mới (kèm ảnh nếu có). */
export async function createAdminCategory(
  adminId: string,
  input: CategoryInput,
  image?: ImageUploadInput,
): Promise<AdminCategoryDto> {
  await io();
  await assertNameAvailable(input.name);
  const slug = await resolveSlug(input.name, input.slug);
  const imageUrl = image ? await uploadImageFile(image, CATEGORY_IMAGE_FOLDER) : (input.imageUrl ?? null);

  const created = await createCategory({
    name: input.name,
    slug,
    description: input.description ?? null,
    imageUrl,
    isActive: input.isActive ?? true,
  });

  await createSystemLog({
    userId: adminId,
    action: "CREATE_CATEGORY",
    entityType: "category",
    entityId: created.id,
    description: `Tạo danh mục "${created.name}".`,
  });

  return toAdminCategoryDto(created, 0);
}

/** T08.2 — Cập nhật danh mục. */
export async function updateAdminCategory(
  adminId: string,
  id: string,
  input: CategoryInput,
  image?: ImageUploadInput,
): Promise<AdminCategoryDto> {
  await io();
  const existing = await findCategoryById(id);
  if (!existing) {
    throw new ServiceError("Không tìm thấy danh mục.", 404);
  }

  await assertNameAvailable(input.name, id);
  const slug = await resolveSlug(input.name, input.slug, id);
  const imageUrl = image
    ? await uploadImageFile(image, CATEGORY_IMAGE_FOLDER)
    : (input.imageUrl ?? existing.imageUrl);

  const updated = await updateCategory(id, {
    name: input.name,
    slug,
    description: input.description ?? null,
    imageUrl,
    isActive: input.isActive ?? existing.isActive,
  });

  // Ảnh cũ bị thay thế ⇒ xóa tệp vật lý để không còn rác trên SSD.
  if (imageUrl !== existing.imageUrl) {
    await deleteImageFile(existing.imageUrl);
  }

  await createSystemLog({
    userId: adminId,
    action: "UPDATE_CATEGORY",
    entityType: "category",
    entityId: updated.id,
    description: `Cập nhật danh mục "${updated.name}".`,
  });

  return toAdminCategoryDto(updated, await countProductsByCategory(id));
}

/**
 * T08.2 — Xóa danh mục. Nếu còn sản phẩm thì không xóa cứng mà chuyển `isActive = false`.
 */
export async function deleteAdminCategory(
  adminId: string,
  id: string,
): Promise<{ deactivated: boolean }> {
  await io();
  const existing = await findCategoryById(id);
  if (!existing) {
    throw new ServiceError("Không tìm thấy danh mục.", 404);
  }

  const productCount = await countProductsByCategory(id);
  if (productCount > 0) {
    await setCategoryActive(id, false);
    await createSystemLog({
      userId: adminId,
      action: "DEACTIVATE_CATEGORY",
      entityType: "category",
      entityId: id,
      description: `Danh mục "${existing.name}" còn ${productCount} sản phẩm nên được chuyển sang ngừng hoạt động.`,
    });
    return { deactivated: true };
  }

  await deleteCategory(id);
  // Xóa cứng danh mục ⇒ xóa luôn tệp ảnh vật lý tương ứng.
  await deleteImageFile(existing.imageUrl);
  await createSystemLog({
    userId: adminId,
    action: "DELETE_CATEGORY",
    entityType: "category",
    entityId: id,
    description: `Xóa danh mục "${existing.name}".`,
  });
  return { deactivated: false };
}
