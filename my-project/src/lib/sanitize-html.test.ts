import { describe, expect, it } from "vitest";
import { isRichTextEmpty, sanitizeRichTextHtml } from "@/lib/sanitize-html";

/** Unit test cho hàm làm sạch HTML của trình soạn thảo trang Giới thiệu (T11 — BR-19). */

describe("sanitizeRichTextHtml", () => {
  it("trả chuỗi rỗng khi đầu vào rỗng hoặc null", () => {
    expect(sanitizeRichTextHtml("")).toBe("");
    expect(sanitizeRichTextHtml(null)).toBe("");
    expect(sanitizeRichTextHtml(undefined)).toBe("");
  });

  it("giữ nguyên định dạng hợp lệ (tiêu đề, danh sách, bảng, hình ảnh, liên kết)", () => {
    const html =
      "<h1>Giới thiệu</h1><p>Đoạn <strong>đậm</strong></p>" +
      "<ul><li>Mục 1</li><li>Mục 2</li></ul>" +
      '<table><tbody><tr><th>Tên</th><td>Giá</td></tr></tbody></table>' +
      '<img src="/uploads/about/a.png" alt="Ảnh">' +
      '<a href="https://vi-du.com">Liên kết</a>';

    const result = sanitizeRichTextHtml(html);

    expect(result).toContain("<h1>Giới thiệu</h1>");
    expect(result).toContain("<strong>đậm</strong>");
    expect(result).toContain("<ul>");
    expect(result).toContain("<table>");
    expect(result).toContain('src="/uploads/about/a.png"');
    expect(result).toContain('href="https://vi-du.com"');
  });

  it("loại bỏ thẻ <script> và nội dung bên trong", () => {
    const result = sanitizeRichTextHtml('<p>An toàn</p><script>alert("xss")</script>');

    expect(result).toContain("<p>An toàn</p>");
    expect(result).not.toContain("script");
    expect(result).not.toContain("alert");
  });

  it("loại bỏ thuộc tính sự kiện on* nhưng giữ thẻ", () => {
    const result = sanitizeRichTextHtml('<p onclick="evil()">Nội dung</p>');

    expect(result).toContain("<p>Nội dung</p>");
    expect(result).not.toContain("onclick");
  });

  it("loại bỏ href nguy hiểm (javascript:)", () => {
    const result = sanitizeRichTextHtml('<a href="javascript:alert(1)">x</a>');

    expect(result).not.toContain("javascript:");
    expect(result).toContain("<a>x</a>");
  });

  it("loại bỏ ảnh dùng src dạng data:", () => {
    const result = sanitizeRichTextHtml('<img src="data:image/png;base64,AAAA">');

    expect(result).not.toContain("data:");
    expect(result).toContain("<img");
  });

  it('thêm rel="noopener noreferrer" cho liên kết target="_blank"', () => {
    const result = sanitizeRichTextHtml('<a href="https://vi-du.com" target="_blank">x</a>');

    expect(result).toContain('rel="noopener noreferrer"');
  });

  it("chỉ giữ thuộc tính style text-align, loại bỏ style khác", () => {
    const result = sanitizeRichTextHtml('<p style="text-align: center; background: red;">x</p>');

    expect(result).toContain("text-align:center");
    expect(result).not.toContain("background");
  });
});

describe("isRichTextEmpty", () => {
  it("trả true cho chuỗi rỗng, null và chỉ có khoảng trắng", () => {
    expect(isRichTextEmpty("")).toBe(true);
    expect(isRichTextEmpty(null)).toBe(true);
    expect(isRichTextEmpty("   ")).toBe(true);
  });

  it("trả true khi chỉ có thẻ rỗng hoặc &nbsp;", () => {
    expect(isRichTextEmpty("<p></p>")).toBe(true);
    expect(isRichTextEmpty("<p>&nbsp;</p>")).toBe(true);
  });

  it("trả false khi có nội dung hiển thị", () => {
    expect(isRichTextEmpty("<p>Xin chào</p>")).toBe(false);
  });
});
