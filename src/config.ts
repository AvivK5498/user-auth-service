import "dotenv/config";

export const config = {
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  jwtSecret: process.env.JWT_SECRET || "dev-secret",
  port: parseInt(process.env.PORT || "3000", 10),
  jwtExpiresIn: "1h" as const,
  sessionTtl: 3600,
} as const;

export function validateConfig(): void {
  if (process.env.NODE_ENV === "production") {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET environment variable is required in production");
    }
    if (process.env.JWT_SECRET === "dev-secret") {
      throw new Error("JWT_SECRET must not be the insecure 'dev-secret' fallback in production");
    }
  }
}

validateConfig();
