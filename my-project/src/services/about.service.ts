import { io } from "next/cache";
import { deleteStoredImage } from "@/lib/image-storage";
import { isRichTextEmpty, sanitizeRichTextHtml } from "@/lib/sanitize-html";
import { ServiceError } from "@/lib/service-error";
import type { AdminAboutPageDto, PublicAboutPageDto } from "@/models/about.model";
import {
  getOrCreateAboutPage,
  updateAboutPage,
  type AboutPageContent,
} from "@/repositories/about-page.repository";
import { createSystemLog } from "@/repositories/system-log.repository";
import { uploadImageFile, validateImageFile, type ImageUploadInput } from "@/services/admin-media.service";
import type { AboutUpdateInput } from "@/validators/about.schema";

/**
 * Service nghiệp vụ trang Giới thiệu (T11 — UC27).
 *
 * - Bảng `about_pages` chỉ có MỘT bản ghi (BR-17).
 * - Khách chỉ thấy nội dung `PUBLISHED` (BR-18).
 * - HTML được làm sạch trước khi lưu và trước khi render (BR-19).
 * - Ảnh (thumbnail + ảnh chèn trong nội dung) CRUD đồng thời SSD và CSDL (BR-20).
 */

/** Thư mục lưu ảnh trang Giới thiệu trong `public/uploads`. */
const ABOUT_IMAGE_FOLDER = "about";

/** Tệp ảnh đã đọc thành Buffer ở tầng Controller. */
export type AboutImageInput = ImageUploadInput;

export type AdminAboutFiles = {
  thumbnail?: AboutImageInput;
};

/** Biểu thức bắt mọi URL ảnh nằm trong thư mục upload của trang Giới thiệu. */
const ABOUT_UPLOAD_URL_PATTERN = /\/uploads\/about\/[A-Za-z0-9._-]+/g;

function collectAboutUploadUrls(html: string | null | undefined): Set<string> {
  if (!html) return new Set();
  return new Set(html.match(ABOUT_UPLOAD_URL_PATTERN) ?? []);
}

function toAdminDto(page: {
  id: bigint;
  title: string;
  thumbnail: string | null;
  content: string | null;
  status: string;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: Date;
}): AdminAboutPageDto {
  return {
    id: String(page.id),
    title: page.title,
    thumbnail: page.thumbnail,
    content: sanitizeRichTextHtml(page.content),
    status: page.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    updatedAt: page.updatedAt.toISOString(),
  };
}

/** Trạng thái trang Giới thiệu chưa có nội dung xuất bản (để frontend hiển thị “đang cập nhật”). */
const EMPTY_PUBLIC_ABOUT_PAGE: PublicAboutPageDto = {
  published: false,
  title: "",
  thumbnail: null,
  content: "",
  metaTitle: null,
  metaDescription: null,
  updatedAt: null,
};

/** T11.2 — Đọc trang Giới thiệu đã xuất bản cho khách (BR-18). */
export async function getPublicAboutPage(): Promise<PublicAboutPageDto> {
  await io();
  const page = await getOrCreateAboutPage();
  const content = sanitizeRichTextHtml(page.content);

  // Chưa xuất bản, hoặc đã xuất bản nhưng hoàn toàn rỗng (không tiêu đề, không ảnh, không nội dung)
  // ⇒ coi như chưa có nội dung để hiển thị trạng thái “đang cập nhật”.
  const hasContent = !isRichTextEmpty(content);
  const hasAnything = Boolean(page.title.trim() || page.thumbnail || hasContent);
  if (page.status !== "PUBLISHED" || !hasAnything) {
    return EMPTY_PUBLIC_ABOUT_PAGE;
  }

  return {
    published: true,
    title: page.title,
    thumbnail: page.thumbnail,
    content,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    updatedAt: page.updatedAt.toISOString(),
  };
}

/** T11.2 — Đọc trang Giới thiệu cho ADMIN (kể cả bản `DRAFT`). */
export async function getAdminAboutPage(): Promise<AdminAboutPageDto> {
  await io();
  const page = await getOrCreateAboutPage();
  return toAdminDto(page);
}

/**
 * T11.2 + T11.5 — Cập nhật nội dung trang Giới thiệu.
 * KHÔNG đổi `status`; ảnh thumbnail mới được lưu vật lý, ảnh cũ bị xóa khỏi SSD.
 */
export async function updateAdminAboutPage(
  adminId: string,
  input: AboutUpdateInput,
  files: AdminAboutFiles = {},
): Promise<AdminAboutPageDto> {
  await io();

  const before = await getOrCreateAboutPage();

  let thumbnail = input.thumbnail ?? null;
  if (files.thumbnail) {
    thumbnail = await uploadImageFile(files.thumbnail, ABOUT_IMAGE_FOLDER);
  }

  const content = sanitizeRichTextHtml(input.content);

  const data: AboutPageContent = {
    title: input.title ?? "",
    thumbnail,
    content,
    metaTitle: input.metaTitle ?? null,
    metaDescription: input.metaDescription ?? null,
  };

  await updateAboutPage(before.id, data);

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
    action: "UPDATE_ABOUT_PAGE",
    entityType: "about_pages",
    entityId: null,
    description: "Cập nhật nội dung trang Giới thiệu.",
  });

  return toAdminDto(await getOrCreateAboutPage());
}

/** T11.2 — Xuất bản trang Giới thiệu (`status = PUBLISHED`, BR-18). */
export async function publishAboutPage(adminId: string): Promise<AdminAboutPageDto> {
  await io();
  const page = await getOrCreateAboutPage();
  await updateAboutPage(page.id, { status: "PUBLISHED" });

  await createSystemLog({
    userId: adminId,
    action: "PUBLISH_ABOUT_PAGE",
    entityType: "about_pages",
    entityId: null,
    description: "Xuất bản trang Giới thiệu.",
  });

  return toAdminDto(await getOrCreateAboutPage());
}

/** T11.2 — Lưu nháp trang Giới thiệu (`status = DRAFT`). */
export async function saveAboutDraft(adminId: string): Promise<AdminAboutPageDto> {
  await io();
  const page = await getOrCreateAboutPage();
  await updateAboutPage(page.id, { status: "DRAFT" });

  await createSystemLog({
    userId: adminId,
    action: "SAVE_ABOUT_DRAFT",
    entityType: "about_pages",
    entityId: null,
    description: "Lưu bản nháp trang Giới thiệu.",
  });

  return toAdminDto(await getOrCreateAboutPage());
}

/**
 * T11.5 — Upload ảnh chèn trong nội dung trình soạn thảo.
 * Trả về URL `/uploads/about/...` để gắn vào HTML.
 */
export async function uploadAboutContentImage(file: ImageUploadInput): Promise<{ url: string }> {
  validateImageFile(file);
  const url = await uploadImageFile(file, ABOUT_IMAGE_FOLDER);
  if (!url.startsWith(`/uploads/${ABOUT_IMAGE_FOLDER}/`)) {
    throw new ServiceError("Không thể lưu ảnh. Vui lòng thử lại.", 500);
  }
  return { url };
}
