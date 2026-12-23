import { describe, expect, it } from "vitest";
import { websiteSettingsUpdateSchema } from "./admin-setting.schema";

const BASE = {
  siteName: "Nông sản địa phương",
};

describe("websiteSettingsUpdateSchema — đường dẫn ảnh", () => {
  it("chấp nhận đường dẫn nội bộ trong public/images (ảnh seed)", () => {
    const result = websiteSettingsUpdateSchema.safeParse({
      ...BASE,
      homeBanner: "/images/site/home-banner.jpg",
      siteLogo: "/images/site/logo.png",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.homeBanner).toBe("/images/site/home-banner.jpg");
    }
  });

  it("chấp nhận đường dẫn ảnh do admin upload trong /uploads", () => {
    const result = websiteSettingsUpdateSchema.safeParse({
      ...BASE,
      homeBanner: "/uploads/banner/banner-1.jpg",
    });
    expect(result.success).toBe(true);
  });

  it("chấp nhận URL ảnh tuyệt đối", () => {
    const result = websiteSettingsUpdateSchema.safeParse({
      ...BASE,
      homeBanner: "https://example.com/banner.jpg",
    });
    expect(result.success).toBe(true);
  });

  it("bỏ trống thì không báo lỗi", () => {
    const result = websiteSettingsUpdateSchema.safeParse({ ...BASE, homeBanner: "" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.homeBanner).toBeUndefined();
  });

  it("từ chối giá trị không phải đường dẫn ảnh", () => {
    const result = websiteSettingsUpdateSchema.safeParse({ ...BASE, homeBanner: "banner.jpg" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Đường dẫn ảnh banner không hợp lệ.");
    }
  });

  it("vẫn chấp nhận số điện thoại tổng đài dạng 1900 0000", () => {
    const result = websiteSettingsUpdateSchema.safeParse({ ...BASE, contactPhone: "1900 0000" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.contactPhone).toBe("19000000");
  });
});
