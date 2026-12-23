/**
 * Đọc và kiểm tra biến môi trường tập trung. Không hardcode secret trong code.
 */

export function getEnv(key: string): string | undefined {
  const value = process.env[key];
  return value === undefined || value === "" ? undefined : value;
}

export function requireEnv(key: string): string {
  const value = getEnv(key);
  if (!value) {
    throw new Error(`Thiếu biến môi trường bắt buộc: ${key}. Vui lòng kiểm tra file .env`);
  }
  return value;
}

export function getNumberEnv(key: string, fallback: number): number {
  const value = getEnv(key);
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export const env = {
  get databaseUrl(): string | undefined {
    return getEnv("DATABASE_URL");
  },
  get appUrl(): string {
    return getEnv("APP_URL") ?? "http://localhost:3000";
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === "production";
  },
  get nodeEnv(): string {
    return process.env.NODE_ENV ?? "development";
  },
};

/**
 * Chuyển thời lượng dạng "15m"/"7d"/"900s" thành số giây.
 */
export function parseDurationToSeconds(input: string, fallback: number): number {
  const match = /^(\d+)\s*(s|m|h|d)?$/i.exec(input.trim());
  if (!match) return fallback;
  const value = Number(match[1]);
  const unit = (match[2] ?? "s").toLowerCase();
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return value * (multipliers[unit] ?? 1);
}
