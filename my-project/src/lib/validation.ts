import type { ZodError, ZodType } from "zod";
import type { ApiErrorField } from "@/types";

/**
 * Tiện ích validate dùng chung cho tầng Controller.
 * Mọi thông báo lỗi trả về cho người dùng đều bằng tiếng Việt.
 */

/** Chuyển lỗi Zod thành danh sách `ApiErrorField` để trả về theo đúng quy ước API. */
export function toApiErrorFields(error: ZodError): ApiErrorField[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map((segment) => String(segment)).join(".") : "form",
    message: issue.message,
  }));
}

export type ValidateResult<T> =
  | { success: true; data: T }
  | { success: false; fields: ApiErrorField[] };

/**
 * Validate dữ liệu bằng Zod schema.
 * `schema` được khai báo là `ZodType<T>` để dùng được cả schema có biến đổi (transform/refine).
 */
export function validate<T>(schema: ZodType<T>, input: unknown): ValidateResult<T> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, fields: toApiErrorFields(result.error) };
}

/** Đọc JSON body an toàn: trả `null` khi body rỗng hoặc không phải JSON hợp lệ. */
export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    const text = await request.text();
    if (!text) return {};
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Chuyển `URLSearchParams` thành object phẳng để đưa vào Zod schema.
 * Giữ nguyên giá trị dạng chuỗi; schema chịu trách nhiệm ép kiểu.
 */
export function searchParamsToObject(searchParams: URLSearchParams): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of searchParams.entries()) {
    result[key] = value;
  }
  return result;
}

/**
 * Chuẩn hóa `searchParams` của Next.js App Router thành object phẳng.
 * Giá trị có thể là mảng khi tham số xuất hiện nhiều lần — chỉ giữ giá trị đầu tiên.
 */
export function flattenSearchParams(
  searchParams: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(searchParams)) {
    if (Array.isArray(value)) {
      if (value.length > 0) result[key] = value[0];
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

