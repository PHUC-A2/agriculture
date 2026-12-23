import { isCloudinaryConfigured, uploadImage } from "@/lib/cloudinary";
import { ServiceError } from "@/lib/service-error";

/**
 * Tiện ích tải ảnh dùng chung cho khu vực quản trị (T08.2–T08.4).
 * Kiểm tra định dạng/dung lượng trước khi đẩy lên Cloudinary và ném `ServiceError(422)`.
 */

export const ADMIN_IMAGE_ALLOWED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
] as const;

export const ADMIN_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/** Tệp ảnh đã được đọc thành Buffer ở tầng Controller. */
export type ImageUploadInput = {
  buffer: Buffer;
  mimeType: string;
  size: number;
};

/** Kiểm tra định dạng/dung lượng ảnh; ném 422 với field tương ứng trên biểu mẫu. */
export function validateImageFile(file: ImageUploadInput, field = "image"): void {
  if (!(ADMIN_IMAGE_ALLOWED_TYPES as readonly string[]).includes(file.mimeType)) {
    const message = "Ảnh phải có định dạng PNG, JPG, WEBP hoặc GIF.";
    throw new ServiceError(message, 422, [{ field, message }]);
  }
  if (file.size > ADMIN_IMAGE_MAX_BYTES) {
    const message = "Ảnh không được vượt quá 5MB.";
    throw new ServiceError(message, 422, [{ field, message }]);
  }
}

/** Kiểm tra và tải một ảnh lên Cloudinary, trả về URL bảo mật. */
export async function uploadImageFile(file: ImageUploadInput, folder: string): Promise<string> {
  validateImageFile(file);
  if (!isCloudinaryConfigured()) {
    throw new ServiceError("Hệ thống chưa cấu hình lưu trữ ảnh. Vui lòng thử lại sau.", 500);
  }
  const uploaded = await uploadImage(file.buffer, folder);
  return uploaded.url;
}

/** Tải tuần tự nhiều ảnh lên Cloudinary, trả về danh sách URL theo đúng thứ tự. */
export async function uploadImageFiles(files: ImageUploadInput[], folder: string): Promise<string[]> {
  const urls: string[] = [];
  for (const file of files) {
    urls.push(await uploadImageFile(file, folder));
  }
  return urls;
}
