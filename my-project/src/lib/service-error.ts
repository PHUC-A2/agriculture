import type { ApiErrorField } from "@/types";

/**
 * Lỗi nghiệp vụ ở tầng Service. Controller bắt lỗi này và chuyển thành response chuẩn
 * `{ error: { message, fields? } }` với đúng HTTP status.
 *
 * Mọi `message` phải bằng tiếng Việt vì được hiển thị trực tiếp cho người dùng.
 */
export class ServiceError extends Error {
  readonly status: number;
  readonly fields?: ApiErrorField[];

  constructor(message: string, status = 400, fields?: ApiErrorField[]) {
    super(message);
    this.name = "ServiceError";
    this.status = status;
    this.fields = fields;
  }
}

export function isServiceError(error: unknown): error is ServiceError {
  return error instanceof ServiceError;
}
