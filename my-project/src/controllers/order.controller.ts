import type { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { created, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { ServiceError } from "@/lib/service-error";
import { readJsonBody, searchParamsToObject, validate } from "@/lib/validation";
import {
  cancelOrder,
  createOrder,
  getOrderDetail,
  getOrderPayment,
  listOrders,
} from "@/services/order.service";
import {
  createOrderSchema,
  orderIdParamSchema,
  orderListQuerySchema,
} from "@/validators/order.schema";

/**
 * Tầng Controller cho đơn hàng phía USER (T05.4 + T06 — UC12–UC15).
 * Người dùng luôn lấy từ JWT (`requireAuth`); không nhận `userId`/tổng tiền từ Frontend.
 */

async function readAndValidate<T>(request: Request, schema: ZodType<T>, message: string): Promise<T> {
  const body = await readJsonBody(request);
  const result = validate(schema, body);
  if (!result.success) {
    throw new ServiceError(message, 422, result.fields);
  }
  return result.data;
}

function readOrderId(orderId: string): string {
  const result = validate(orderIdParamSchema, { id: orderId });
  if (!result.success) {
    throw new ServiceError("Mã đơn hàng không hợp lệ.", 422, result.fields);
  }
  return result.data.id;
}

/** GET /api/orders — danh sách đơn hàng (lọc trạng thái + phân trang). */
export async function listOrdersController(request: Request): Promise<NextResponse> {
  const user = await requireAuth();
  const result = validate(orderListQuerySchema, searchParamsToObject(new URL(request.url).searchParams));
  if (!result.success) {
    throw new ServiceError("Tham số lọc đơn hàng không hợp lệ.", 422, result.fields);
  }
  return ok(await listOrders(user.id, result.data));
}

/** POST /api/orders — tạo đơn hàng từ giỏ hiện tại. */
export async function createOrderController(request: Request): Promise<NextResponse> {
  const user = await requireAuth();
  const input = await readAndValidate(request, createOrderSchema, "Thông tin đặt hàng không hợp lệ.");
  return created(await createOrder(user.id, input));
}

/** GET /api/orders/[id] — chi tiết đơn hàng. */
export async function getOrderDetailController(orderId: string): Promise<NextResponse> {
  const user = await requireAuth();
  return ok(await getOrderDetail(user.id, readOrderId(orderId)));
}

/** GET /api/orders/[id]/payment — thông tin thanh toán (QR/COD). */
export async function getOrderPaymentController(orderId: string): Promise<NextResponse> {
  const user = await requireAuth();
  return ok(await getOrderPayment(user.id, readOrderId(orderId)));
}

/** POST /api/orders/[id]/cancel — hủy đơn hàng (chỉ khi PENDING_CONFIRMATION). */
export async function cancelOrderController(orderId: string): Promise<NextResponse> {
  const user = await requireAuth();
  return ok(await cancelOrder(user.id, readOrderId(orderId)));
}
