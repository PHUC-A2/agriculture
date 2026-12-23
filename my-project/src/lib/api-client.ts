import type { ApiError, ApiErrorField, ApiSuccess } from "@/types";

/**
 * Client gọi API dùng chung cho các biểu mẫu phía trình duyệt.
 * - Tự gắn `Content-Type: application/json` và `credentials: "include"` (gửi kèm HttpOnly Cookie).
 * - Bóc tách response theo quy ước `{ data }` / `{ error: { message, fields? } }`.
 * - Ném `ApiClientError` để form hiển thị lỗi tiếng Việt và lỗi theo từng field.
 */

export class ApiClientError extends Error {
  readonly status: number;
  readonly fields: ApiErrorField[];

  constructor(message: string, status: number, fields: ApiErrorField[] = []) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.fields = fields;
  }

  /** Chuyển danh sách lỗi field thành map `tên field → thông báo` để gán vào form. */
  fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const item of this.fields) {
      result[item.field] = item.message;
    }
    return result;
  }
}

export type ApiRequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
};

const GENERIC_ERROR_MESSAGE = "Đã xảy ra lỗi. Vui lòng thử lại sau.";

/** Lấy thông báo lỗi tiếng Việt để hiển thị cho người dùng từ một lỗi bất kỳ. */
export function getErrorMessage(error: unknown, fallback: string = GENERIC_ERROR_MESSAGE): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Bóc tách response theo quy ước `{ data }` / `{ error: { message, fields? } }`. */
async function parseResponse<T>(response: Response): Promise<T> {
  let payload: ApiSuccess<T> | ApiError | null = null;
  try {
    payload = (await response.json()) as ApiSuccess<T> | ApiError;
  } catch {
    payload = null;
  }

  if (!response.ok || payload === null || "error" in payload) {
    const error = payload !== null && "error" in payload ? payload.error : undefined;
    throw new ApiClientError(error?.message ?? GENERIC_ERROR_MESSAGE, response.status, error?.fields ?? []);
  }

  return payload.data;
}

export async function apiRequest<T>(url: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = "GET", body } = options;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiClientError("Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.", 0);
  }

  return parseResponse<T>(response);
}

/**
 * Gửi biểu mẫu kèm tệp (`multipart/form-data`) — dùng cho tải ảnh lên Cloudinary.
 * KHÔNG tự đặt `Content-Type` để trình duyệt sinh boundary chính xác.
 */
export async function apiUpload<T>(
  url: string,
  formData: FormData,
  method: "POST" | "PATCH" = "POST",
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { method, credentials: "include", body: formData });
  } catch {
    throw new ApiClientError("Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.", 0);
  }

  return parseResponse<T>(response);
}
