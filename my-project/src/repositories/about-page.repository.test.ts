import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho About Page Repository (T11 — nhiều bài viết Giới thiệu có slug riêng). */
const m = vi.hoisted(() => ({
  prisma: {
    aboutPage: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: m.prisma }));

import {
  createAboutPage,
  deleteAboutPage,
  findAboutPageById,
  findAboutPageBySlug,
  listAboutPagesAdmin,
  listPublishedAboutPages,
  updateAboutPage,
} from "@/repositories/about-page.repository";

function aboutRow(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(1),
    slug: "gioi-thieu",
    title: "Về chúng tôi",
    thumbnail: null,
    content: null,
    status: "DRAFT",
    metaTitle: null,
    metaDescription: null,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-01T00:00:00Z"),
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.prisma.$transaction.mockImplementation((ops: unknown[]) => Promise.all(ops));
});

describe("createAboutPage", () => {
  it("lưu bài viết kèm slug và mặc định trạng thái DRAFT", async () => {
    m.prisma.aboutPage.create.mockResolvedValue(aboutRow());

    await createAboutPage({
      slug: "gioi-thieu",
      title: "Về chúng tôi",
      thumbnail: null,
      content: "<p>x</p>",
      metaTitle: null,
      metaDescription: null,
    });

    expect(m.prisma.aboutPage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ slug: "gioi-thieu", status: "DRAFT" }),
      }),
    );
  });
});

describe("updateAboutPage", () => {
  it("cập nhật theo khóa chính", async () => {
    m.prisma.aboutPage.update.mockResolvedValue(aboutRow({ status: "PUBLISHED" }));

    const result = await updateAboutPage(BigInt(1), { status: "PUBLISHED" });

    expect(m.prisma.aboutPage.update).toHaveBeenCalledWith({
      where: { id: BigInt(1) },
      data: { status: "PUBLISHED" },
    });
    expect(result.status).toBe("PUBLISHED");
  });
});

describe("findAboutPageById / findAboutPageBySlug", () => {
  it("tra cứu theo id và theo slug bằng findUnique", async () => {
    m.prisma.aboutPage.findUnique.mockResolvedValue(aboutRow());

    await findAboutPageById(BigInt(1));
    await findAboutPageBySlug("gioi-thieu");

    expect(m.prisma.aboutPage.findUnique).toHaveBeenNthCalledWith(1, { where: { id: BigInt(1) } });
    expect(m.prisma.aboutPage.findUnique).toHaveBeenNthCalledWith(2, {
      where: { slug: "gioi-thieu" },
    });
  });

  it("trả null khi không tìm thấy", async () => {
    m.prisma.aboutPage.findUnique.mockResolvedValue(null);

    await expect(findAboutPageById(BigInt(99))).resolves.toBeNull();
  });
});

describe("deleteAboutPage", () => {
  it("xóa theo khóa chính", async () => {
    m.prisma.aboutPage.delete.mockResolvedValue(aboutRow());

    await deleteAboutPage(BigInt(1));

    expect(m.prisma.aboutPage.delete).toHaveBeenCalledWith({ where: { id: BigInt(1) } });
  });
});

describe("listAboutPagesAdmin", () => {
  it("lọc theo keyword trên tiêu đề và slug, sắp xếp updatedAt giảm dần, có phân trang", async () => {
    m.prisma.aboutPage.findMany.mockResolvedValue([aboutRow()]);
    m.prisma.aboutPage.count.mockResolvedValue(1);

    const result = await listAboutPagesAdmin({ keyword: "chung", page: 2, pageSize: 10 });

    expect(m.prisma.aboutPage.findMany).toHaveBeenCalledWith({
      where: {
        OR: [{ title: { contains: "chung" } }, { slug: { contains: "chung" } }],
      },
      orderBy: { updatedAt: "desc" },
      skip: 10,
      take: 10,
    });
    expect(result).toEqual({ items: [aboutRow()], total: 1 });
  });

  it("không lọc khi không có keyword", async () => {
    m.prisma.aboutPage.findMany.mockResolvedValue([]);
    m.prisma.aboutPage.count.mockResolvedValue(0);

    await listAboutPagesAdmin({ page: 1, pageSize: 10 });

    expect(m.prisma.aboutPage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {}, skip: 0, take: 10 }),
    );
  });
});

describe("listPublishedAboutPages", () => {
  it("chỉ lấy bản PUBLISHED, sắp xếp mới nhất trước", async () => {
    m.prisma.aboutPage.findMany.mockResolvedValue([aboutRow({ status: "PUBLISHED" })]);

    await listPublishedAboutPages();

    expect(m.prisma.aboutPage.findMany).toHaveBeenCalledWith({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
    });
  });
});
