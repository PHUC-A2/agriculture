import { v2 as cloudinary } from "cloudinary";
import { getEnv } from "@/lib/env";

/**
 * Cloudinary service — lưu trữ ảnh sản phẩm, ảnh đại diện và logo website.
 * Nếu thiếu cấu hình, hàm sẽ ném lỗi rõ ràng thay vì gây lỗi mơ hồ.
 */

let configured = false;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    getEnv("CLOUDINARY_CLOUD_NAME") &&
      getEnv("CLOUDINARY_API_KEY") &&
      getEnv("CLOUDINARY_API_SECRET"),
  );
}

function ensureConfigured(): void {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Chưa cấu hình Cloudinary. Vui lòng bổ sung CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET trong .env",
    );
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: getEnv("CLOUDINARY_CLOUD_NAME"),
      api_key: getEnv("CLOUDINARY_API_KEY"),
      api_secret: getEnv("CLOUDINARY_API_SECRET"),
      secure: true,
    });
    configured = true;
  }
}

export type UploadedImage = {
  url: string;
  publicId: string;
};

export async function uploadImage(
  file: Buffer,
  folder = "my-project",
): Promise<UploadedImage> {
  ensureConfigured();
  return new Promise<UploadedImage>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error || !result) {
          reject(new Error("Tải ảnh lên Cloudinary thất bại."));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(file);
  });
}

export async function deleteImage(publicId: string): Promise<void> {
  ensureConfigured();
  await cloudinary.uploader.destroy(publicId);
}
