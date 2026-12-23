import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

/**
 * Prisma singleton (tránh tạo nhiều client khi hot-reload trong môi trường dev).
 * Prisma 7 bắt buộc dùng driver adapter cho runtime.
 *
 * Lưu ý: driver `mariadb` chỉ chấp nhận connection string scheme `mariadb://`,
 * nên ta tự parse DATABASE_URL (mysql://...) thành cấu hình pool.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function buildPoolConfig(databaseUrl: string) {
  const url = new URL(databaseUrl);
  const database = url.pathname.replace(/^\//, "");
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    connectionLimit: 5,
  };
}

function createPrismaClient(): PrismaClient {
  const databaseUrl = env.databaseUrl;
  if (!databaseUrl) {
    throw new Error("Thiếu biến môi trường DATABASE_URL. Vui lòng kiểm tra file .env");
  }

  const poolConfig = buildPoolConfig(databaseUrl);
  const adapter = new PrismaMariaDb(poolConfig, { database: poolConfig.database });

  return new PrismaClient({ adapter });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (!env.isProduction) {
  globalForPrisma.prisma = prisma;
}

export default prisma;
