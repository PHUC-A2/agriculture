import sanitizeHtml from "sanitize-html";

/**
 * Làm sạch HTML do ADMIN soạn bằng trình soạn thảo (TipTap) — BR-19.
 *
 * Mục đích: giữ nguyên toàn bộ định dạng hợp lệ (tiêu đề, đoạn văn, danh sách, bảng,
 * hình ảnh, liên kết…) nhưng loại bỏ thẻ/thuộc tính nguy hiểm (`<script>`, `<iframe>`,
 * thuộc tính `on*`, `javascript:`…) để chống XSS.
 *
 * Được gọi ở CẢ hai thời điểm: trước khi lưu (Service) và trước khi render (trang khách).
 */

/** Nhóm thẻ HTML hợp lệ mà trình soạn thảo có thể sinh ra. */
const ALLOWED_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "br",
  "hr",
  "span",
  "div",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "sub",
  "sup",
  "ul",
  "ol",
  "li",
  "blockquote",
  "pre",
  "code",
  "a",
  "img",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "colgroup",
  "col",
  "caption",
] as const;

/** Thuộc tính hợp lệ theo từng thẻ. `*` áp dụng cho mọi thẻ (chỉ cho phép `style` đã lọc). */
const ALLOWED_ATTRIBUTES = {
  a: ["href", "target", "rel", "title"],
  img: ["src", "alt", "title", "width", "height"],
  th: ["colspan", "rowspan", "scope"],
  td: ["colspan", "rowspan"],
  col: ["span", "width"],
  colgroup: ["span"],
  code: ["class"],
  pre: ["class"],
  "*": ["style"],
};

/**
 * Làm sạch một chuỗi HTML từ trình soạn thảo.
 * Trả về chuỗi rỗng nếu đầu vào rỗng.
 */
export function sanitizeRichTextHtml(html: string | null | undefined): string {
  if (!html) return "";

  return sanitizeHtml(html, {
    allowedTags: [...ALLOWED_TAGS],
    allowedAttributes: ALLOWED_ATTRIBUTES,
    // Chỉ cho phép căn lề; mọi thuộc tính style khác (kèm biểu thức nguy hiểm) bị loại bỏ.
    allowedStyles: {
      "*": {
        "text-align": [/^(?:left|right|center|justify)$/],
      },
    },
    // Cho phép URL tương đối (`/uploads/...`); chặn `javascript:`, `data:`…
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    // Liên kết mở tab mới luôn được gắn rel an toàn.
    transformTags: {
      a: (tagName, attribs) => {
        const next = { ...attribs };
        if (next.target === "_blank") {
          next.rel = "noopener noreferrer";
        }
        return { tagName, attribs: next };
      },
    },
  });
}

/** Kiểm tra nội dung HTML sau khi làm sạch có ý nghĩa hiển thị hay không (không chỉ khoảng trắng). */
export function isRichTextEmpty(html: string | null | undefined): boolean {
  if (!html) return true;
  const stripped = html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  return stripped.length === 0;
}
