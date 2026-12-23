import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho About Page Repository (T11 — BR-17): đảm bảo luôn chỉ thao tác trên một bản ghi. */
const m = vi.hoisted(() => ({
  prisma: {
    aboutPage: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: m.prisma }));

import {
  createAboutPage,
  findAboutPage,
  getOrCreateAboutPage,
  updateAboutPage,
} from "@/repositories/about-page.repository";

function aboutRow(overrides: Record<string, unknown> = {}) {
  return {
    id: BigInt(1),
    title: "",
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
});

describe("findAboutPage", () => {
  it("truy vấn bản ghi đầu tiên theo thứ tự id tăng dần", async () => {
    m.prisma.aboutPage.findFirst.mockResolvedValue(aboutRow());

    const result = await findAboutPage();

    expect(m.prisma.aboutPage.findFirst).toHaveBeenCalledWith({ orderBy: { id: "asc" } });
    expect(result?.id).toBe(BigInt(1));
  });
});

describe("getOrCreateAboutPage", () => {
  it("trả bản ghi hiện có khi đã tồn tại", async () => {
    m.prisma.aboutPage.findFirst.mockResolvedValue(aboutRow({ title: "Đã có" }));

    const result = await getOrCreateAboutPage();

    expect(result.title).toBe("Đã có");
    expect(m.prisma.aboutPage.create).not.toHaveBeenCalled();
  });

  it("tự tạo bản ghi DRAFT rỗng khi chưa có bản ghi nào", async () => {
    m.prisma.aboutPage.findFirst.mockResolvedValue(null);
    m.prisma.aboutPage.create.mockResolvedValue(aboutRow());

    const result = await getOrCreateAboutPage();

    expect(m.prisma.aboutPage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "DRAFT", title: "" }) }),
    );
    expect(result.status).toBe("DRAFT");
  });
});

describe("createAboutPage", () => {
  it("mặc định tạo bản ghi DRAFT khi không truyền status", async () => {
    m.prisma.aboutPage.create.mockResolvedValue(aboutRow());

    await createAboutPage({
      title: "T",
      thumbnail: null,
      content: "<p>x</p>",
      metaTitle: null,
      metaDescription: null,
    });

    expect(m.prisma.aboutPage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "DRAFT" }) }),
    );
  });
});

describe("updateAboutPage", () => {
  it("cập nhật theo khóa chính, không tạo bản ghi mới", async () => {
    m.prisma.aboutPage.update.mockResolvedValue(aboutRow({ status: "PUBLISHED" }));

    const result = await updateAboutPage(BigInt(1), { status: "PUBLISHED" });

    expect(m.prisma.aboutPage.update).toHaveBeenCalledWith({
      where: { id: BigInt(1) },
      data: { status: "PUBLISHED" },
    });
    expect(m.prisma.aboutPage.create).not.toHaveBeenCalled();
    expect(result.status).toBe("PUBLISHED");
  });
});
