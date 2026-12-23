/**
 * Zod schema dùng để validate dữ liệu đầu vào ở phía server (không tin tưởng Frontend).
 *
 * Các schema cụ thể (auth, product, order, payment, address...) sẽ được bổ sung theo Task.
 * Thông báo lỗi validate phải viết bằng tiếng Việt.
 */
export * from "./auth.schema";
export * from "./catalog.schema";
export * from "./cart.schema";
export * from "./address.schema";
export * from "./order.schema";
export * from "./account.schema";
