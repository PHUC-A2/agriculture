/**
 * DTO nghiệp vụ cho trang Giới thiệu (T11 — UC27).
 *
 * `content` luôn là HTML đã được làm sạch (BR-19) trước khi trả ra ngoài.
 */

/** Trạng thái Nháp/Xuất bản của trang Giới thiệu (BR-18). */
export type AboutPageStatusCode = "DRAFT" | "PUBLISHED";

/** Bản ghi trang Giới thiệu nhìn từ khu vực quản trị (kèm cả bản `DRAFT`). */
export type AdminAboutPageDto = {
  id: string;
  title: string;
  thumbnail: string | null;
  content: string;
  status: AboutPageStatusCode;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: string;
};

/** Trang Giới thiệu hiển thị cho khách — chỉ nội dung đã xuất bản. */
export type PublicAboutPageDto = {
  /** `true` khi đã có nội dung xuất bản; `false` thì frontend hiển thị “đang cập nhật”. */
  published: boolean;
  title: string;
  thumbnail: string | null;
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: string | null;
};
