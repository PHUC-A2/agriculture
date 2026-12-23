/**
 * Kiểu dữ liệu dùng chung toàn hệ thống.
 */

export type ApiSuccess<T> = {
  data: T;
};

export type ApiErrorField = {
  field: string;
  message: string;
};

export type ApiError = {
  error: {
    message: string;
    fields?: ApiErrorField[];
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export type Pagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export type Paginated<T> = {
  items: T[];
  pagination: Pagination;
};

export type AuthenticatedUser = {
  id: string;
  email: string;
  role: "ADMIN" | "USER";
  sessionId: string;
};
