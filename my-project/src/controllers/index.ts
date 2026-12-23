/**
 * Tầng Controller: tiếp nhận request, gọi Service và trả về response chuẩn.
 *
 * Quy ước response thống nhất cho toàn hệ thống:
 * - Thành công: `{ data }`
 * - Thất bại: `{ error: { message, fields? } }` (message tiếng Việt)
 *
 * Các controller cụ thể (auth, cart, order, payment, admin...) sẽ được bổ sung
 * theo từng Task (T03–T10). Xem `src/lib/api-response.ts` để dùng các helper.
 */
export * from "./auth.controller";
export * from "./catalog.controller";
export * from "./cart.controller";
export * from "./address.controller";
export * from "./order.controller";
