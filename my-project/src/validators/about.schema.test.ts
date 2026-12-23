import { describe, expect, it } from "vitest";
import { aboutUpdateSchema } from "@/validators/about.schema";

/** Unit test cho schema validate trang Giới thiệu (T11 — UC27). */

describe("aboutUpdateSchema", () => {
  it("chấp nhận payload đầy đủ hợp lệ", () => {
    const result = aboutUpdateSchema.safeParse({
      title: "Về chúng tôi",
      thumbnail: "/uploads/about/a.png",
      content: "<p>Nội dung</p>",
      metaTitle: "SEO Title",
      metaDescription: "SEO Description",
    });

    expect(result.success).toBe(true);
  });

  it("chấp nhận payload rỗng (mọi field tùy chọn)", () => {
    expect(aboutUpdateSchema.safeParse({}).success).toBe(true);
  });

  it("chuỗi rỗng được chuyển thành undefined", () => {
    const result = aboutUpdateSchema.safeParse({
      title: "",
      thumbnail: "",
      content: "",
      metaTitle: "",
      metaDescription: "",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBeUndefined();
      expect(result.data.thumbnail).toBeUndefined();
      expect(result.data.content).toBeUndefined();
    }
  });

  it("từ chối đường dẫn ảnh không hợp lệ", () => {
    const result = aboutUpdateSchema.safeParse({ thumbnail: "khong-phai-url" });

    expect(result.success).toBe(false);
  });

  it("từ chối tiêu đề vượt quá 255 ký tự", () => {
    const result = aboutUpdateSchema.safeParse({ title: "a".repeat(256) });

    expect(result.success).toBe(false);
  });

  it("từ chối SEO Description vượt quá 500 ký tự", () => {
    const result = aboutUpdateSchema.safeParse({ metaDescription: "a".repeat(501) });

    expect(result.success).toBe(false);
  });
});
