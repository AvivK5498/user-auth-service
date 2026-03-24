import "dotenv/config";

export const config = {
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  jwtSecret: process.env.JWT_SECRET || "dev-secret",
  port: parseInt(process.env.PORT || "3000", 10),
  jwtExpiresIn: "1h" as const,
  sessionTtl: 3600,
} as const;

export function validateConfig(): void {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is required but not set");
  }

  if (process.env.NODE_ENV === "production" && process.env.JWT_SECRET === "dev-secret") {
    throw new Error("JWT_SECRET must not be 'dev-secret' in production");
  }
}
