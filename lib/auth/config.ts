const DEFAULT_ACCESS_TOKEN_TTL = 900;
const DEFAULT_REFRESH_TOKEN_TTL_DAYS = 30;
const DEFAULT_BCRYPT_ROUNDS = 12;

function readInt(name: string, fallback: number): number {
  const value = process.env[name];
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const authConfig = {
  jwtSecret: process.env.JWT_SECRET ?? "",
  accessTokenTtlSeconds: readInt(
    "ACCESS_TOKEN_TTL_SECONDS",
    DEFAULT_ACCESS_TOKEN_TTL,
  ),
  refreshTokenTtlDays: readInt(
    "REFRESH_TOKEN_TTL_DAYS",
    DEFAULT_REFRESH_TOKEN_TTL_DAYS,
  ),
  bcryptRounds: Math.max(
    12,
    readInt("BCRYPT_ROUNDS", DEFAULT_BCRYPT_ROUNDS),
  ),
  allowedOrigin: process.env.ALLOWED_ORIGIN ?? "https://app.yourbank.com",
  lockoutMaxAttempts: 5,
  lockoutWindowMinutes: 15,
  rateLimit: {
    loginIp: readInt("RATE_LIMIT_LOGIN_IP", 20),
    loginUser: readInt("RATE_LIMIT_LOGIN_USER", 10),
    refreshIp: readInt("RATE_LIMIT_REFRESH_IP", 30),
    refreshDevice: readInt("RATE_LIMIT_REFRESH_DEVICE", 15),
    windowSeconds: readInt("RATE_LIMIT_WINDOW_SECONDS", 900),
  },
} as const;

export function assertAuthConfig(): void {
  if (!authConfig.jwtSecret || authConfig.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters long.");
  }
}
