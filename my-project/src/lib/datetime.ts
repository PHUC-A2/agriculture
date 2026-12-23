/**
 * Tiện ích thời gian phía server.
 */

/**
 * Lấy năm hiện tại dùng cho phần bản quyền ở layout/footer.
 * Bọc trong `"use cache"` để Cache Components không coi đây là giá trị
 * không ổn định khi prerender.
 */
export async function getCurrentYear(): Promise<number> {
  "use cache";
  return new Date().getFullYear();
}
