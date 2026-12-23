import { handleController } from "@/lib/controller";
import { createOrderController, listOrdersController } from "@/controllers/order.controller";

/** GET /api/orders — T06.3: danh sách đơn hàng của người dùng (lọc trạng thái + phân trang). */
export async function GET(request: Request) {
  return handleController(() => listOrdersController(request));
}

/** POST /api/orders — T05.4: tạo đơn hàng từ giỏ hiện tại (transaction trừ tồn kho). */
export async function POST(request: Request) {
  return handleController(() => createOrderController(request));
}
