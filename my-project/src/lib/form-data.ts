/**
 * Tiện ích đọc `FormData` ở tầng Controller (upload ảnh qua multipart/form-data).
 * Phân biệt rõ "không gửi" (undefined) và "gửi rỗng" ("") để Service xử lý đúng.
 */

/** Tệp nhị phân đã đọc thành Buffer — cấu trúc tương thích `ImageUploadInput` của Service. */
export type UploadFileInput = {
  buffer: Buffer;
  mimeType: string;
  size: number;
};

/** Đọc một field dạng chuỗi; trả `undefined` nếu field không được gửi. */
export function readFormField(formData: FormData, name: string): string | undefined {
  if (!formData.has(name)) return undefined;
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

/** Đọc một field dạng tệp (bỏ qua tệp rỗng). */
export async function readFileField(
  formData: FormData,
  name: string,
): Promise<UploadFileInput | undefined> {
  const value = formData.get(name);
  if (!(value instanceof File) || value.size === 0) return undefined;
  return { buffer: Buffer.from(await value.arrayBuffer()), mimeType: value.type, size: value.size };
}

/** Đọc nhiều tệp cùng tên field (bỏ qua tệp rỗng). */
export async function readFileFields(formData: FormData, name: string): Promise<UploadFileInput[]> {
  const values = formData.getAll(name);
  const files: UploadFileInput[] = [];
  for (const value of values) {
    if (value instanceof File && value.size > 0) {
      files.push({ buffer: Buffer.from(await value.arrayBuffer()), mimeType: value.type, size: value.size });
    }
  }
  return files;
}
