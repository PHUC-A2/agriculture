import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/api-response";

/**
 * GET /api/health — kiểm tra kết nối hệ thống (T01.2).
 * (Với Cache Components, route handler không cần `dynamic = "force-dynamic"`;
 * truy vấn CSDL dưới đây luôn chạy ở thời điểm request.)
 * Trả về theo cấu trúc { data }.
 */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[HEALTH_CHECK_FAILED]", error);
    return ok(
      {
        status: "degraded",
        database: "disconnected",
        timestamp: new Date().toISOString(),
      },
      503,
    );
  }
}
