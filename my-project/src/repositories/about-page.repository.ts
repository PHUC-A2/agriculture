import type { AboutPage } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { AboutPageStatusCode } from "@/models/about.model";

/**
 * Repository: truy vấn bảng `about_pages` (T11 — trang Giới thiệu).
 *
 * BR-17: bảng chỉ tồn tại MỘT bản ghi duy nhất; mọi thao tác đọc/ghi đều nhắm vào
 * bản ghi đó, không tạo thêm dòng mới.
 */

/** Dữ liệu nội dung trang Giới thiệu (không gồm `status`). */
export type AboutPageContent = {
  title: string;
  thumbnail: string | null;
  content: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
};

/** Lấy bản ghi trang Giới thiệu duy nhất (null nếu CSDL chưa có bản ghi nào). */
export function findAboutPage(): Promise<AboutPage | null> {
  return prisma.aboutPage.findFirst({ orderBy: { id: "asc" } });
}

/** Tạo bản ghi trang Giới thiệu — chỉ dùng cho lần khởi tạo đầu tiên. */
export function createAboutPage(
  data: AboutPageContent & { status?: AboutPageStatusCode },
): Promise<AboutPage> {
  return prisma.aboutPage.create({
    data: {
      title: data.title,
      thumbnail: data.thumbnail,
      content: data.content,
      status: data.status ?? "DRAFT",
      metaTitle: data.metaTitle,
      metaDescription: data.metaDescription,
    },
  });
}

/** Cập nhật bản ghi trang Giới thiệu theo khóa chính (KHÔNG tạo bản ghi mới). */
export function updateAboutPage(
  id: bigint,
  data: Partial<AboutPageContent> & { status?: AboutPageStatusCode },
): Promise<AboutPage> {
  return prisma.aboutPage.update({ where: { id }, data });
}

/**
 * Lấy bản ghi trang Giới thiệu duy nhất; nếu chưa có thì tạo một bản ghi `DRAFT` rỗng.
 * Đảm bảo mọi luồng nghiệp vụ luôn thao tác trên đúng một bản ghi (BR-17).
 */
export async function getOrCreateAboutPage(): Promise<AboutPage> {
  const existing = await findAboutPage();
  if (existing) return existing;

  return createAboutPage({
    title: "",
    thumbnail: null,
    content: null,
    metaTitle: null,
    metaDescription: null,
    status: "DRAFT",
  });
}
