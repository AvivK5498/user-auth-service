import "dotenv/config";

export const config = {
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  jwtSecret: process.env.JWT_SECRET || "dev-secret",
  port: parseInt(process.env.PORT || "3000", 10),
  jwtExpiresIn: "1h" as const,
  sessionTtl: 3600,
} as const;

/**
 * Validates that all required environment variables are present.
 * Throws a fatal Error in production if any are missing so the
 * container fails fast with a clear log message instead of silently
 * serving 500s with a fallback "dev-secret".
 */
export function validateConfig(): void {
  if (process.env.NODE_ENV !== "production") return;

  const missing: string[] = [];

  if (!process.env.JWT_SECRET) {
    missing.push("JWT_SECRET");
  }
  if (!process.env.REDIS_URL) {
    missing.push("REDIS_URL");
  }

  if (missing.length > 0) {
    throw new Error(
      `FATAL: Missing required environment variable(s) in production: ${missing.join(", ")}. ` +
        "Refusing to start."
    );
  }
}
