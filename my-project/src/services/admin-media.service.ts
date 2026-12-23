import { deleteStoredImage, saveImage } from "@/lib/image-storage";
import { ServiceError } from "@/lib/service-error";

/**
 * Tiện ích tải ảnh dùng chung cho khu vực quản trị (T08.2–T08.4).
 * Kiểm tra định dạng/dung lượng trước khi ghi ảnh xuống đĩa và ném `ServiceError(422)`.
 * Ảnh được lưu vật lý trong `public/uploads/<folder>/`; CSDL chỉ lưu URL.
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

/** Kiểm tra và ghi một ảnh xuống đĩa, trả về URL công khai để lưu vào CSDL. */
export async function uploadImageFile(file: ImageUploadInput, folder: string): Promise<string> {
  validateImageFile(file);
  return saveImage({ buffer: file.buffer, mimeType: file.mimeType }, folder);
}

/** Kiểm tra và ghi tuần tự nhiều ảnh xuống đĩa, trả về danh sách URL theo đúng thứ tự. */
export async function uploadImageFiles(files: ImageUploadInput[], folder: string): Promise<string[]> {
  const urls: string[] = [];
  for (const file of files) {
    urls.push(await uploadImageFile(file, folder));
  }
  return urls;
}

/** Xóa tệp ảnh vật lý theo URL đã lưu (gọi khi xóa/cập nhật ảnh để dọn cả SSD lẫn CSDL). */
export async function deleteImageFile(url: string | null | undefined): Promise<void> {
  await deleteStoredImage(url);
}
