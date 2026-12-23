import type { AboutPage, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { AboutPageStatusCode } from "@/models/about.model";

/**
 * Repository: truy vấn bảng `about_pages` (T11 — nhiều bài viết trang Giới thiệu).
 *
 * Mỗi dòng là một bài viết có `slug` riêng; khu vực công khai chỉ đọc bản `PUBLISHED`.
 */

/** Dữ liệu nội dung một bài viết Giới thiệu (không gồm `status`). */
export type AboutPageContent = {
  slug: string;
  title: string;
  thumbnail: string | null;
  content: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
};

export type AboutPageInput = AboutPageContent & { status?: AboutPageStatusCode };

/** Tạo một bài viết Giới thiệu mới (mặc định `DRAFT` khi không truyền status). */
export function createAboutPage(data: AboutPageInput): Promise<AboutPage> {
  return prisma.aboutPage.create({
    data: {
      slug: data.slug,
      title: data.title,
      thumbnail: data.thumbnail,
      content: data.content,
      status: data.status ?? "DRAFT",
      metaTitle: data.metaTitle,
      metaDescription: data.metaDescription,
    },
  });
}

/** Cập nhật một bài viết Giới thiệu theo khóa chính. */
export function updateAboutPage(
  id: bigint,
  data: Partial<AboutPageContent> & { status?: AboutPageStatusCode },
): Promise<AboutPage> {
  return prisma.aboutPage.update({ where: { id }, data });
}

export function findAboutPageById(id: bigint): Promise<AboutPage | null> {
  return prisma.aboutPage.findUnique({ where: { id } });
}

export function findAboutPageBySlug(slug: string): Promise<AboutPage | null> {
  return prisma.aboutPage.findUnique({ where: { slug } });
}

export function deleteAboutPage(id: bigint): Promise<AboutPage> {
  return prisma.aboutPage.delete({ where: { id } });
}

export type ListAboutPagesAdminParams = {
  keyword?: string;
  page: number;
  pageSize: number;
};

/** Danh sách bài viết Giới thiệu (mọi trạng thái) kèm tìm kiếm + phân trang. */
export async function listAboutPagesAdmin(
  params: ListAboutPagesAdminParams,
): Promise<{ items: AboutPage[]; total: number }> {
  const where: Prisma.AboutPageWhereInput = params.keyword
    ? {
        OR: [
          { title: { contains: params.keyword } },
          { slug: { contains: params.keyword } },
        ],
      }
    : {};
  const skip = (params.page - 1) * params.pageSize;

  const [items, total] = await prisma.$transaction([
    prisma.aboutPage.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip,
      take: params.pageSize,
    }),
    prisma.aboutPage.count({ where }),
  ]);

  return { items, total };
}

/** Danh sách bài viết Giới thiệu đã xuất bản cho khách (mới nhất trước). */
export function listPublishedAboutPages(): Promise<AboutPage[]> {
  return prisma.aboutPage.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
  });
}
