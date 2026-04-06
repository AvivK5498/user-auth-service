import "dotenv/config";

export const config = {
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  jwtSecret: process.env.JWT_SECRET,
  port: parseInt(process.env.PORT || "3000", 10),
  jwtExpiresIn: "1h" as const,
  sessionTtl: 3600,
} as const;

export function validateConfig(): void {
  const missing: string[] = [];

  if (!config.jwtSecret) missing.push("JWT_SECRET");

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}
