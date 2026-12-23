/**
 * DTO nghiệp vụ cho các bài viết trang Giới thiệu (T11 — UC27).
 *
 * `content` luôn là HTML đã được làm sạch (BR-19) trước khi trả ra ngoài.
 */

/** Trạng thái Nháp/Xuất bản của bài viết Giới thiệu (BR-18). */
export type AboutPageStatusCode = "DRAFT" | "PUBLISHED";

/** Bài viết Giới thiệu nhìn từ khu vực quản trị (kèm cả bản `DRAFT`). */
export type AdminAboutPageDto = {
  id: string;
  slug: string;
  title: string;
  thumbnail: string | null;
  content: string;
  status: AboutPageStatusCode;
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Bài viết Giới thiệu rút gọn dùng cho danh sách quản trị. */
export type AdminAboutPageListItemDto = {
  id: string;
  slug: string;
  title: string;
  thumbnail: string | null;
  status: AboutPageStatusCode;
  createdAt: string;
  updatedAt: string;
};

/** Bài viết Giới thiệu hiển thị cho khách — chỉ nội dung đã xuất bản. */
export type PublicAboutPageDto = {
  id: string;
  slug: string;
  title: string;
  thumbnail: string | null;
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: string;
};

/** Bài viết Giới thiệu rút gọn dùng cho danh sách phía khách. */
export type PublicAboutPageListItemDto = {
  id: string;
  slug: string;
  title: string;
  thumbnail: string | null;
  excerpt: string;
  updatedAt: string;
};
