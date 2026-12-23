import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Lưu trữ ảnh tải lên trực tiếp trên đĩa (vật lý) — không dùng dịch vụ lưu trữ ngoài.
 *
 * Quy ước:
 * - Ảnh nằm trong `public/uploads/<folder>/` nên Next.js phục vụ tĩnh qua URL `/uploads/<folder>/<file>`.
 * - Cơ sở dữ liệu **chỉ lưu URL** (`/uploads/...`), không lưu dữ liệu nhị phân.
 * - Khi CRUD ảnh phải gọi `deleteStoredImage` để xóa cả tệp trên SSD, tránh tệp mồ côi.
 */

/** Tên thư mục vật lý chứa ảnh tải lên (đặt trong `public/`). */
const UPLOAD_DIRECTORY_NAME = "uploads";

/** Tiền tố URL công khai tương ứng với thư mục ảnh tải lên. */
const UPLOAD_URL_PREFIX = `/${UPLOAD_DIRECTORY_NAME}`;

/** Ánh xạ MIME hợp lệ sang phần mở rộng tệp được lưu. */
const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Tệp ảnh cần lưu (đã đọc thành Buffer ở tầng Controller). */
export type ImageFileInput = {
  buffer: Buffer;
  mimeType: string;
};

/** Đường dẫn tuyệt đối của thư mục gốc chứa ảnh tải lên. */
export function getUploadRoot(): string {
  return path.join(process.cwd(), "public", UPLOAD_DIRECTORY_NAME);
}

/**
 * Ghi ảnh xuống đĩa với tên duy nhất và trả về URL công khai để lưu vào CSDL.
 * Ném lỗi nếu định dạng ảnh không được hỗ trợ.
 */
export async function saveImage(file: ImageFileInput, folder: string): Promise<string> {
  const extension = MIME_EXTENSIONS[file.mimeType];
  if (!extension) {
    throw new Error("Định dạng ảnh không được hỗ trợ để lưu trữ.");
  }

  const directory = path.join(getUploadRoot(), folder);
  await mkdir(directory, { recursive: true });

  const fileName = `${randomUUID()}.${extension}`;
  await writeFile(path.join(directory, fileName), file.buffer);

  return `${UPLOAD_URL_PREFIX}/${folder}/${fileName}`;
}

/**
 * Xóa tệp ảnh vật lý tương ứng với URL đã lưu trong CSDL.
 * Bỏ qua URL rỗng hoặc URL không thuộc thư mục upload (dữ liệu cũ/nhập tay) để tránh xóa nhầm.
 * Không ném lỗi khi tệp không tồn tại — dữ liệu CSDL vẫn được dọn bình thường.
 */
export async function deleteStoredImage(url: string | null | undefined): Promise<void> {
  if (!url || !url.startsWith(`${UPLOAD_URL_PREFIX}/`)) return;

  const root = getUploadRoot();
  const target = path.resolve(root, url.slice(UPLOAD_URL_PREFIX.length + 1));

  // Chặn path traversal: tệp bắt buộc phải nằm trong thư mục upload.
  if (!target.startsWith(`${root}${path.sep}`)) return;

  await unlink(target).catch(() => undefined);
}
