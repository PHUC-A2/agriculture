import type { NextResponse } from "next/server";
import { apiErrors, errorResponse } from "@/lib/api-response";
import { isServiceError } from "@/lib/service-error";

/**
 * Bọc Controller: chuyển `ServiceError` thành response chuẩn
 * `{ error: { message, fields? } }` với đúng HTTP status, các lỗi khác trả 500.
 * Không trả stack trace ra ngoài.
 */
export async function handleController(
  handler: () => Promise<NextResponse>,
): Promise<NextResponse> {
  try {
    return await handler();
  } catch (error) {
    if (isServiceError(error)) {
      return errorResponse(error.message, error.status, error.fields);
    }
    console.error("[API_ERROR]", error);
    return apiErrors.serverError();
  }
}
