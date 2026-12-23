/**
 * Zod schema dùng để validate dữ liệu đầu vào ở phía server (không tin tưởng Frontend).
 *
 * Các schema cụ thể (auth, product, order, payment, address...) sẽ được bổ sung theo Task.
 * Thông báo lỗi validate phải viết bằng tiếng Việt.
 */
export * from "./auth.schema";
export * from "./catalog.schema";
/**
 * `productListQuerySchema`/`ProductListQueryInput` tồn tại ở cả `catalog.schema` (danh sách
 * công khai) lẫn `product.schema` (danh sách quản trị); re-export tường minh để tránh xung đột.
 */
export { productListQuerySchema, type ProductListQueryInput } from "./catalog.schema";
export * from "./cart.schema";
export * from "./address.schema";
export * from "./order.schema";
export * from "./account.schema";
export * from "./product.schema";
export * from "./inventory.schema";
export * from "./admin-order.schema";
export * from "./admin-setting.schema";
export * from "./about.schema";
