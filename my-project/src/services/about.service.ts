import { io } from "next/cache";
import { deleteStoredImage } from "@/lib/image-storage";
import { sanitizeRichTextHtml } from "@/lib/sanitize-html";
import { ServiceError } from "@/lib/service-error";
import { slugify } from "@/lib/utils";
import type {
  AboutPageStatusCode,
  AdminAboutPageDto,
  AdminAboutPageListItemDto,
  PublicAboutPageDto,
  PublicAboutPageListItemDto,
} from "@/models/about.model";
import type { Paginated } from "@/types";
import {
  createAboutPage,
  deleteAboutPage,
  findAboutPageById,
  findAboutPageBySlug,
  listAboutPagesAdmin,
  listPublishedAboutPages,
  updateAboutPage,
} from "@/repositories/about-page.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import { uploadImageFile, validateImageFile, type ImageUploadInput } from "@/services/admin-media.service";
import type { AboutInput, AboutListQueryInput } from "@/validators/about.schema";

/**
 * Service nghiệp vụ các bài viết trang Giới thiệu (T11 — UC27).
 *
 * - Mỗi bài viết là một bản ghi `about_pages` có `slug` riêng; ADMIN CRUD đầy đủ cả bản nháp lẫn đã xuất bản.
 * - Khách chỉ thấy bài viết `PUBLISHED` (BR-18).
 * - HTML được làm sạch trước khi lưu và trước khi render (BR-19).
 * - Ảnh (thumbnail + ảnh chèn trong nội dung) CRUD đồng thời SSD và CSDL (BR-20).
 */

/** Thư mục lưu ảnh trang Giới thiệu trong `public/uploads`. */
const ABOUT_IMAGE_FOLDER = "about";

/** Slug dự phòng khi tiêu đề không sinh được slug hợp lệ. */
const ABOUT_FALLBACK_SLUG = "gioi-thieu";

/** Tệp ảnh đã đọc thành Buffer ở tầng Controller. */
export type AboutImageInput = ImageUploadInput;

/** Biểu thức bắt mọi URL ảnh nằm trong thư mục upload của trang Giới thiệu. */
const ABOUT_UPLOAD_URL_PATTERN = /\/uploads\/about\/[A-Za-z0-9._-]+/g;

/** Độ dài tối đa của đoạn trích hiển thị trong danh sách phía khách. */
const EXCERPT_MAX_LENGTH = 180;

function collectAboutUploadUrls(html: string | null | undefined): Set<string> {
  if (!html) return new Set();
  return new Set(html.match(ABOUT_UPLOAD_URL_PATTERN) ?? []);
}

function toStatusCode(status: string): AboutPageStatusCode {
  return status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
}

type AboutPageRow = {
  id: bigint;
  slug: string;
  title: string;
  thumbnail: string | null;
  content: string | null;
  status: string;
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function toAdminDto(page: AboutPageRow): AdminAboutPageDto {
  return {
    id: String(page.id),
    slug: page.slug,
    title: page.title,
    thumbnail: page.thumbnail,
    content: sanitizeRichTextHtml(page.content),
    status: toStatusCode(page.status),
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    createdAt: page.createdAt.toISOString(),
    updatedAt: page.updatedAt.toISOString(),
  };
}

function toAdminListItemDto(page: AboutPageRow): AdminAboutPageListItemDto {
  return {
    id: String(page.id),
    slug: page.slug,
    title: page.title,
    thumbnail: page.thumbnail,
    status: toStatusCode(page.status),
    createdAt: page.createdAt.toISOString(),
    updatedAt: page.updatedAt.toISOString(),
  };
}

function toPublicDto(page: AboutPageRow): PublicAboutPageDto {
  return {
    id: String(page.id),
    slug: page.slug,
    title: page.title,
    thumbnail: page.thumbnail,
    content: sanitizeRichTextHtml(page.content),
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    updatedAt: page.updatedAt.toISOString(),
  };
}

/** Đoạn trích cho danh sách: ưu tiên SEO Description, nếu trống thì lấy văn bản thuần từ nội dung. */
function toExcerpt(metaDescription: string | null, content: string | null): string {
  const text = (content ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (metaDescription?.trim() || text).slice(0, EXCERPT_MAX_LENGTH);
}

function toPublicListItemDto(page: AboutPageRow): PublicAboutPageListItemDto {
  return {
    id: String(page.id),
    slug: page.slug,
    title: page.title,
    thumbnail: page.thumbnail,
    excerpt: toExcerpt(page.metaDescription, page.content),
    updatedAt: page.updatedAt.toISOString(),
  };
}

/** Chuyển chuỗi id thành khóa chính; báo lỗi 404 khi không phải số (tránh `BigInt` ném lỗi). */
function parseAboutId(id: string): bigint {
  if (!/^\d+$/.test(id)) {
    throw new ServiceError("Không tìm thấy bài viết.", 404);
  }
  return BigInt(id);
}

/**
 * Xác định slug cuối cùng: dùng slug người dùng nhập (báo lỗi nếu trùng),
 * hoặc sinh an toàn từ tiêu đề và thêm hậu tố số khi bị chiếm.
 */
async function resolveAboutSlug(title: string, provided?: string, excludeId?: bigint): Promise<string> {
  if (provided) {
    const existing = await findAboutPageBySlug(provided);
    if (existing && existing.id !== excludeId) {
      throw new ServiceError("Đường dẫn (slug) đã tồn tại.", 409, [
        { field: "slug", message: "Đường dẫn (slug) đã tồn tại." },
      ]);
    }
    return provided;
  }

  const base = slugify(title) || ABOUT_FALLBACK_SLUG;
  let candidate = base;
  let counter = 2;
  for (;;) {
    const existing = await findAboutPageBySlug(candidate);
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

/** T11.2 — Danh sách bài viết Giới thiệu cho khách (chỉ bản `PUBLISHED`). */
export async function listPublicAboutPages(): Promise<PublicAboutPageListItemDto[]> {
  await io();
  const pages = await listPublishedAboutPages();
  return pages.map(toPublicListItemDto);
}

/** T11.2 — Đọc một bài viết Giới thiệu đã xuất bản theo slug (404 nếu không có hoặc là bản nháp). */
export async function getPublicAboutPageBySlug(slug: string): Promise<PublicAboutPageDto> {
  await io();
  const page = await findAboutPageBySlug(slug);
  if (!page || page.status !== "PUBLISHED") {
    throw new ServiceError("Không tìm thấy bài viết.", 404);
  }
  return toPublicDto(page);
}

/** T11.2 — Danh sách bài viết Giới thiệu cho ADMIN (kể cả bản nháp) + tìm kiếm + phân trang. */
export async function listAdminAboutPages(
  query: AboutListQueryInput,
): Promise<Paginated<AdminAboutPageListItemDto>> {
  await io();
  const { items, total } = await listAboutPagesAdmin({
    keyword: query.keyword,
    page: query.page,
    pageSize: query.pageSize,
  });

  return {
    items: items.map(toAdminListItemDto),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

/** T11.2 — Đọc một bài viết theo id để chỉnh sửa (kể cả bản `DRAFT`). */
export async function getAdminAboutPageById(id: string): Promise<AdminAboutPageDto> {
  await io();
  const page = await findAboutPageById(parseAboutId(id));
  if (!page) {
    throw new ServiceError("Không tìm thấy bài viết.", 404);
  }
  return toAdminDto(page);
}

/** T11.2 — Tạo bài viết Giới thiệu mới. */
export async function createAdminAboutPage(
  adminId: string,
  input: AboutInput,
): Promise<AdminAboutPageDto> {
  await io();
  const slug = await resolveAboutSlug(input.title, input.slug);
  const content = sanitizeRichTextHtml(input.content);
  const status = input.status ?? "DRAFT";

  const created = await createAboutPage({
    slug,
    title: input.title,
    thumbnail: input.thumbnail ?? null,
    content,
    metaTitle: input.metaTitle ?? null,
    metaDescription: input.metaDescription ?? null,
    status,
  });

  await createSystemLog({
    userId: adminId,
    action: status === "PUBLISHED" ? "PUBLISH_ABOUT_PAGE" : "CREATE_ABOUT_PAGE",
    entityType: "about_pages",
    entityId: String(created.id),
    description: `Tạo bài viết Giới thiệu "${created.title}".`,
  });

  return toAdminDto(created);
}

/**
 * T11.2 + T11.5 — Cập nhật một bài viết Giới thiệu.
 * `status` do người dùng chọn (Lưu nháp / Xuất bản); thumbnail mới thay thế được dọn khỏi SSD (BR-20).
 */
export async function updateAdminAboutPage(
  adminId: string,
  id: string,
  input: AboutInput,
): Promise<AdminAboutPageDto> {
  await io();
  const pageId = parseAboutId(id);
  const before = await findAboutPageById(pageId);
  if (!before) {
    throw new ServiceError("Không tìm thấy bài viết.", 404);
  }

  const slug = await resolveAboutSlug(input.title, input.slug, pageId);
  const thumbnail = input.thumbnail ?? null;
  const content = sanitizeRichTextHtml(input.content);
  const status = input.status ?? toStatusCode(before.status);

  const updated = await updateAboutPage(pageId, {
    slug,
    title: input.title,
    thumbnail,
    content,
    metaTitle: input.metaTitle ?? null,
    metaDescription: input.metaDescription ?? null,
    status,
  });

  // Ảnh thumbnail cũ bị thay thế ⇒ xóa tệp vật lý (BR-20).
  if (before.thumbnail && before.thumbnail !== thumbnail) {
    await deleteStoredImage(before.thumbnail);
  }

  // Ảnh chèn trong nội dung không còn được tham chiếu ⇒ xóa tệp vật lý (BR-20).
  const removed = collectAboutUploadUrls(before.content);
  for (const url of collectAboutUploadUrls(content)) removed.delete(url);
  removed.delete(thumbnail ?? "");
  for (const url of removed) {
    await deleteStoredImage(url);
  }

  await createSystemLog({
    userId: adminId,
    action: status === "PUBLISHED" ? "PUBLISH_ABOUT_PAGE" : "UPDATE_ABOUT_PAGE",
    entityType: "about_pages",
    entityId: String(updated.id),
    description: `Cập nhật bài viết Giới thiệu "${updated.title}".`,
  });

  return toAdminDto(updated);
}

/** T11.2 — Xóa một bài viết Giới thiệu cùng toàn bộ ảnh liên quan (BR-20). */
export async function deleteAdminAboutPage(
  adminId: string,
  id: string,
): Promise<{ deleted: boolean }> {
  await io();
  const pageId = parseAboutId(id);
  const page = await findAboutPageById(pageId);
  if (!page) {
    throw new ServiceError("Không tìm thấy bài viết.", 404);
  }

  await deleteAboutPage(pageId);

  if (page.thumbnail) {
    await deleteStoredImage(page.thumbnail);
  }
  for (const url of collectAboutUploadUrls(page.content)) {
    await deleteStoredImage(url);
  }

  await createSystemLog({
    userId: adminId,
    action: "DELETE_ABOUT_PAGE",
    entityType: "about_pages",
    entityId: String(pageId),
    description: `Xóa bài viết Giới thiệu "${page.title}".`,
  });

  return { deleted: true };
}

/**
 * T11.5 — Upload ảnh chèn trong nội dung trình soạn thảo (cũng dùng cho ảnh đại diện).
 * Trả về URL `/uploads/about/...` để gắn vào HTML hoặc lưu làm `thumbnail`.
 */
export async function uploadAboutContentImage(file: ImageUploadInput): Promise<{ url: string }> {
  validateImageFile(file);
  const url = await uploadImageFile(file, ABOUT_IMAGE_FOLDER);
  if (!url.startsWith(`/uploads/${ABOUT_IMAGE_FOLDER}/`)) {
    throw new ServiceError("Không thể lưu ảnh. Vui lòng thử lại.", 500);
  }
  return { url };
}
