import { describe, expect, it } from "vitest";
import {
  aboutIdParamSchema,
  aboutInputSchema,
  aboutListQuerySchema,
  aboutSlugParamSchema,
} from "@/validators/about.schema";

/** Unit test cho schema validate các bài viết trang Giới thiệu (T11 — UC27). */

describe("aboutInputSchema", () => {
  it("chấp nhận payload đầy đủ hợp lệ", () => {
    const result = aboutInputSchema.safeParse({
      title: "Về chúng tôi",
      slug: "ve-chung-toi",
      thumbnail: "/uploads/about/a.png",
      content: "<p>Nội dung</p>",
      metaTitle: "SEO Title",
      metaDescription: "SEO Description",
      status: "PUBLISHED",
    });

    expect(result.success).toBe(true);
  });

  it("bắt buộc có tiêu đề", () => {
    expect(aboutInputSchema.safeParse({}).success).toBe(false);
    expect(aboutInputSchema.safeParse({ title: "" }).success).toBe(false);
    expect(aboutInputSchema.safeParse({ title: "   " }).success).toBe(false);
  });

  it("chuỗi rỗng ở các field tùy chọn được chuyển thành undefined", () => {
    const result = aboutInputSchema.safeParse({
      title: "Về chúng tôi",
      slug: "",
      thumbnail: "",
      content: "",
      metaTitle: "",
      metaDescription: "",
      status: "",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.slug).toBeUndefined();
      expect(result.data.thumbnail).toBeUndefined();
      expect(result.data.content).toBeUndefined();
      expect(result.data.metaTitle).toBeUndefined();
      expect(result.data.status).toBeUndefined();
    }
  });

  it("chấp nhận slug hợp lệ và từ chối slug sai định dạng", () => {
    expect(aboutInputSchema.safeParse({ title: "T", slug: "ve-chung-toi-2" }).success).toBe(true);
    expect(aboutInputSchema.safeParse({ title: "T", slug: "Về chúng tôi" }).success).toBe(false);
    expect(aboutInputSchema.safeParse({ title: "T", slug: "ve_chung_toi" }).success).toBe(false);
  });

  it("từ chối đường dẫn ảnh đại diện không hợp lệ", () => {
    expect(aboutInputSchema.safeParse({ title: "T", thumbnail: "khong-phai-url" }).success).toBe(
      false,
    );
    expect(
      aboutInputSchema.safeParse({ title: "T", thumbnail: "/uploads/about/a.png" }).success,
    ).toBe(true);
  });

  it("từ chối tiêu đề vượt quá 255 ký tự", () => {
    expect(aboutInputSchema.safeParse({ title: "a".repeat(256) }).success).toBe(false);
  });

  it("từ chối SEO Description vượt quá 500 ký tự", () => {
    expect(
      aboutInputSchema.safeParse({ title: "T", metaDescription: "a".repeat(501) }).success,
    ).toBe(false);
  });

  it("từ chối trạng thái không hợp lệ", () => {
    expect(aboutInputSchema.safeParse({ title: "T", status: "ARCHIVED" }).success).toBe(false);
    expect(aboutInputSchema.safeParse({ title: "T", status: "DRAFT" }).success).toBe(true);
  });
});

describe("aboutListQuerySchema", () => {
  it("áp dụng giá trị mặc định cho phân trang", () => {
    const result = aboutListQuerySchema.safeParse({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(12);
    }
  });

  it("nhận keyword tìm kiếm", () => {
    const result = aboutListQuerySchema.safeParse({ keyword: "giới thiệu", page: "2" });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.keyword).toBe("giới thiệu");
      expect(result.data.page).toBe(2);
    }
  });
});

describe("aboutSlugParamSchema / aboutIdParamSchema", () => {
  it("chấp nhận slug và id hợp lệ", () => {
    expect(aboutSlugParamSchema.safeParse({ slug: "ve-chung-toi" }).success).toBe(true);
    expect(aboutIdParamSchema.safeParse({ id: "12" }).success).toBe(true);
  });

  it("từ chối slug/id rỗng", () => {
    expect(aboutSlugParamSchema.safeParse({ slug: "" }).success).toBe(false);
    expect(aboutIdParamSchema.safeParse({ id: "" }).success).toBe(false);
  });
});
