import { hash as argonHash, verify as argonVerify } from "@node-rs/argon2";

/**
 * Hash/verify mật khẩu bằng Argon2id (bắt buộc theo pttkht.md mục 6.6).
 *
 * Tách riêng khỏi `src/lib/auth.ts` để có thể dùng trong script Node
 * (`prisma/seed.ts`, `prisma/bootstrap-admin.ts`) mà không kéo theo
 * phụ thuộc runtime của Next.js (`next/headers`).
 */

/** Giá trị `2` tương ứng `Algorithm.Argon2id` của @node-rs/argon2. */
const ARGON2ID = 2;

const HASH_OPTIONS = {
  algorithm: ARGON2ID,
  memoryCost: 19456, // 19 MiB — khuyến nghị OWASP
  timeCost: 2,
  parallelism: 1,
} as const;

export async function hashPassword(password: string): Promise<string> {
  return argonHash(password, HASH_OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await argonVerify(passwordHash, password);
  } catch {
    return false;
  }
}
