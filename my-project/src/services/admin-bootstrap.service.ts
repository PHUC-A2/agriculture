import { createHmac } from "node:crypto";
import { Prisma, PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getEnv, requireEnv } from "@/lib/env";
import { USER_ROLES } from "@/constants/roles";

/**
 * Nghiệp vụ đặc biệt: khởi tạo và đồng bộ ADMIN duy nhất từ `.env`
 * (pttkht.md mục VIII — Chức năng 19).
 *
 * Nguyên tắc bắt buộc:
 * 1. Chạy một lần trước khi server nhận traffic (script `prisma/bootstrap-admin.ts`),
 *    KHÔNG chạy trong từng request.
 * 2. Dùng transaction + khóa ở tầng Database để tránh hai tiến trình cùng tạo ADMIN.
 * 3. ADMIN được định danh bằng bản ghi `admin_bootstrap`, không dựa vào email.
 * 4. Khi ENV không đổi: tuyệt đối không hash và ghi đè lại mật khẩu.
 * 5. Khi ENV đổi: cập nhật ADMIN và fingerprint trong cùng transaction.
 * 6. Khi thông tin đăng nhập (email/mật khẩu) đổi: thu hồi các phiên cũ.
 * 7. Không cho phép tạo ADMIN thứ hai qua API/giao diện/seed.
 */

/** Tên khóa Database dùng cho `GET_LOCK` của MySQL. */
export const BOOTSTRAP_LOCK_NAME = "agriculture_admin_bootstrap_lock";
const BOOTSTRAP_LOCK_TIMEOUT_SECONDS = 15;
/** Thời gian tối đa cho transaction (hash Argon2id + thao tác DB). */
const BOOTSTRAP_TRANSACTION_TIMEOUT_MS = 30_000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MIN_SECRET_LENGTH = 16;

export type AdminEnvConfig = {
  name: string;
  email: string;
  password: string;
  secret: string;
};

export type AdminBootstrapStatus = "created" | "unchanged" | "updated";

export type AdminBootstrapResult = {
  status: AdminBootstrapStatus;
  adminUserId: string;
  /** Danh sách các trường đã đồng bộ (chỉ có khi `status = "updated"`). */
  changes: string[];
  message: string;
};

/** Lỗi nghiệp vụ bootstrap — dùng để dừng khởi động với thông báo tiếng Việt rõ ràng. */
export class AdminBootstrapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminBootstrapError";
  }
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Đọc và kiểm tra cấu hình ADMIN từ `.env`.
 * Ném `AdminBootstrapError` (tiếng Việt) nếu thiếu hoặc không hợp lệ.
 */
export function readAdminEnvConfig(): AdminEnvConfig {
  const name = normalizeName(requireEnv("ADMIN_NAME"));
  const email = normalizeEmail(requireEnv("ADMIN_EMAIL"));
  const password = requireEnv("ADMIN_PASSWORD");
  const secret = getEnv("ADMIN_BOOTSTRAP_SECRET");

  if (!name) {
    throw new AdminBootstrapError("ADMIN_NAME không được để trống. Vui lòng kiểm tra file .env");
  }
  if (!EMAIL_PATTERN.test(email)) {
    throw new AdminBootstrapError(`ADMIN_EMAIL "${email}" không đúng định dạng email. Vui lòng kiểm tra file .env`);
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AdminBootstrapError(`ADMIN_PASSWORD phải có tối thiểu ${MIN_PASSWORD_LENGTH} ký tự. Vui lòng kiểm tra file .env`);
  }
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new AdminBootstrapError(
      `ADMIN_BOOTSTRAP_SECRET là bắt buộc và phải có tối thiểu ${MIN_SECRET_LENGTH} ký tự. Vui lòng kiểm tra file .env`,
    );
  }

  return { name, email, password, secret };
}

/**
 * Tạo fingerprint (HMAC-SHA256) từ cấu hình ADMIN đã chuẩn hóa.
 * Dùng secret riêng để tránh lộ dấu vân tay có thể bị dùng để kiểm tra mật khẩu.
 */
export function computeAdminFingerprint(config: AdminEnvConfig): string {
  const payload = [normalizeName(config.name), normalizeEmail(config.email), config.password].join("\n");
  return createHmac("sha256", config.secret).update(payload, "utf8").digest("hex");
}

async function acquireLock(tx: Prisma.TransactionClient): Promise<void> {
  const rows = await tx.$queryRaw<Array<{ acquired: number | bigint | null }>>(
    Prisma.sql`SELECT GET_LOCK(${BOOTSTRAP_LOCK_NAME}, ${BOOTSTRAP_LOCK_TIMEOUT_SECONDS}) AS acquired`,
  );
  const acquired = rows?.[0]?.acquired;
  if (acquired === null || acquired === undefined || Number(acquired) !== 1) {
    throw new AdminBootstrapError(
      "Không lấy được khóa bootstrap ADMIN (có tiến trình khác đang khởi tạo). Vui lòng thử lại.",
    );
  }
}

async function releaseLock(tx: Prisma.TransactionClient): Promise<void> {
  await tx.$queryRaw(Prisma.sql`SELECT RELEASE_LOCK(${BOOTSTRAP_LOCK_NAME})`);
}

/**
 * Đồng bộ ADMIN duy nhất từ cấu hình `.env`.
 *
 * @param config Cấu hình ADMIN (mặc định đọc từ `.env`).
 * @param client Prisma client (cho phép inject khi test).
 */
export async function syncAdminFromEnv(
  config: AdminEnvConfig = readAdminEnvConfig(),
  client: PrismaClient = prisma,
): Promise<AdminBootstrapResult> {
  const fingerprint = computeAdminFingerprint(config);

  return client.$transaction(
    async (tx) => {
      await acquireLock(tx);
      try {
        const adminCount = await tx.user.count({ where: { role: USER_ROLES.ADMIN } });
        if (adminCount > 1) {
          throw new AdminBootstrapError(
            `Phát hiện ${adminCount} tài khoản ADMIN trong Database. Hệ thống chỉ cho phép duy nhất 1 ADMIN. ` +
              "Vui lòng xử lý thủ công trước khi khởi động lại.",
          );
        }

        const bootstrap = await tx.adminBootstrap.findFirst();

        // --- Trường hợp 1: chưa có bản ghi bootstrap ---
        if (!bootstrap) {
          if (adminCount === 1) {
            throw new AdminBootstrapError(
              "Tồn tại tài khoản ADMIN nhưng không có bản ghi admin_bootstrap tương ứng (dữ liệu không hợp lệ). " +
                "Vui lòng xử lý thủ công trước khi khởi động lại.",
            );
          }

          const admin = await tx.user.create({
            data: {
              fullName: config.name,
              email: config.email,
              passwordHash: await hashPassword(config.password),
              role: USER_ROLES.ADMIN,
              emailVerifiedAt: new Date(),
            },
          });
          await tx.adminBootstrap.create({
            data: { adminUserId: admin.id, envFingerprint: fingerprint, lastSyncedAt: new Date() },
          });
          await tx.systemLog.create({
            data: {
              userId: admin.id,
              action: "ADMIN_BOOTSTRAP_CREATE",
              entityType: "admin_bootstrap",
              entityId: admin.id,
              description: "Khởi tạo tài khoản ADMIN từ biến môi trường.",
            },
          });

          return {
            status: "created",
            adminUserId: admin.id,
            changes: [],
            message: "Đã khởi tạo tài khoản ADMIN từ .env.",
          } satisfies AdminBootstrapResult;
        }

        // --- Trường hợp 2: đã có bản ghi bootstrap ---
        const admin = await tx.user.findUnique({ where: { id: bootstrap.adminUserId } });
        if (!admin || admin.role !== USER_ROLES.ADMIN) {
          throw new AdminBootstrapError(
            "Bản ghi admin_bootstrap trỏ tới tài khoản không hợp lệ hoặc không phải ADMIN. " +
              "Vui lòng xử lý thủ công trước khi khởi động lại.",
          );
        }

        // ENV không đổi (fingerprint trùng) → giữ nguyên, KHÔNG hash/ghi đè mật khẩu.
        if (bootstrap.envFingerprint === fingerprint) {
          return {
            status: "unchanged",
            adminUserId: admin.id,
            changes: [],
            message: "Cấu hình ADMIN không đổi — giữ nguyên tài khoản hiện tại.",
          } satisfies AdminBootstrapResult;
        }

        // ENV thay đổi → xác định chính xác trường nào thay đổi.
        const nameChanged = admin.fullName !== config.name;
        const emailChanged = admin.email !== config.email;
        const passwordChanged = !(await verifyPassword(admin.passwordHash, config.password));

        if (emailChanged) {
          const conflict = await tx.user.findFirst({
            where: { email: config.email, NOT: { id: admin.id } },
            select: { id: true },
          });
          if (conflict) {
            throw new AdminBootstrapError(
              `Email ADMIN "${config.email}" đã được dùng bởi tài khoản khác. Vui lòng đổi ADMIN_EMAIL.`,
            );
          }
        }

        const changes: string[] = [];
        if (nameChanged) changes.push("họ tên");
        if (emailChanged) changes.push("email");
        if (passwordChanged) changes.push("mật khẩu");
        if (changes.length === 0) changes.push("fingerprint cấu hình");

        await tx.user.update({
          where: { id: admin.id },
          data: {
            fullName: config.name,
            email: config.email,
            ...(passwordChanged ? { passwordHash: await hashPassword(config.password) } : {}),
            ...(admin.emailVerifiedAt ? {} : { emailVerifiedAt: new Date() }),
          },
        });

        // Thay đổi thông tin đăng nhập → thu hồi toàn bộ phiên cũ.
        if (emailChanged || passwordChanged) {
          await tx.userSession.updateMany({
            where: { userId: admin.id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }

        await tx.adminBootstrap.update({
          where: { id: bootstrap.id },
          data: { envFingerprint: fingerprint, lastSyncedAt: new Date() },
        });

        await tx.systemLog.create({
          data: {
            userId: admin.id,
            action: "ADMIN_BOOTSTRAP_SYNC",
            entityType: "admin_bootstrap",
            entityId: admin.id,
            description: `Đồng bộ ADMIN từ .env: ${changes.join(", ")}.`,
          },
        });

        return {
          status: "updated",
          adminUserId: admin.id,
          changes,
          message: `Đã đồng bộ ADMIN từ .env (${changes.join(", ")}).`,
        } satisfies AdminBootstrapResult;
      } finally {
        await releaseLock(tx);
      }
    },
    { maxWait: 10_000, timeout: BOOTSTRAP_TRANSACTION_TIMEOUT_MS },
  );
}
