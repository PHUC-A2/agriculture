import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { AdminBootstrapError, syncAdminFromEnv } from "@/services/admin-bootstrap.service";

/**
 * Script khởi tạo/đồng bộ ADMIN duy nhất từ `.env` (pttkht.md mục VIII).
 *
 * Chạy MỘT LẦN trước khi Next.js nhận traffic:
 *   npm run bootstrap:admin
 *
 * Khi cấu hình ADMIN không hợp lệ hoặc Database có nhiều ADMIN/invalid → thoát với mã lỗi
 * để tiến trình khởi động dừng lại (không tự ý xóa tài khoản).
 */
async function main(): Promise<void> {
  try {
    const result = await syncAdminFromEnv();
    console.log(
      `[bootstrap-admin] ${result.message} (status=${result.status}, adminUserId=${result.adminUserId})`,
    );
  } catch (error) {
    if (error instanceof AdminBootstrapError) {
      console.error(`[bootstrap-admin] DỪNG KHỞI ĐỘNG: ${error.message}`);
    } else {
      console.error("[bootstrap-admin] Lỗi không mong đợi khi đồng bộ ADMIN:", error);
    }
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();
