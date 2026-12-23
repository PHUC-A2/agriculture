import { NextResponse } from "next/server";
import type { ApiErrorField } from "@/types";

/**
 * Chuẩn hóa response API:
 * - Thành công: { data }
 * - Lỗi: { error: { message, fields? } }
 * - Mọi message hiển thị cho người dùng bằng tiếng Việt.
 */

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function created<T>(data: T): NextResponse {
  return ok(data, 201);
}

export function errorResponse(
  message: string,
  status: number,
  fields?: ApiErrorField[],
): NextResponse {
  return NextResponse.json(
    { error: fields && fields.length > 0 ? { message, fields } : { message } },
    { status },
  );
}

export const apiErrors = {
  badRequest: (message = "Dữ liệu không hợp lệ.", fields?: ApiErrorField[]) =>
    errorResponse(message, 400, fields),
  unauthorized: (message = "Bạn cần đăng nhập để thực hiện thao tác này.") =>
    errorResponse(message, 401),
  forbidden: (message = "Bạn không có quyền thực hiện thao tác này.") =>
    errorResponse(message, 403),
  notFound: (message = "Không tìm thấy dữ liệu yêu cầu.") => errorResponse(message, 404),
  conflict: (message = "Dữ liệu đã tồn tại.") => errorResponse(message, 409),
  validation: (message = "Dữ liệu không hợp lệ.", fields?: ApiErrorField[]) =>
    errorResponse(message, 422, fields),
  serverError: (message = "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.") =>
    errorResponse(message, 500),
};

/**
 * Bọc try/catch cho Route Handler, không trả stack trace ra ngoài.
 */
export async function handleRoute<T>(handler: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await handler();
  } catch (error) {
    console.error("[API_ERROR]", error);
    return apiErrors.serverError();
  }
}
