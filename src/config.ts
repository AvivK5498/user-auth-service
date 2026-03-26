import "dotenv/config";

if (!process.env.JWT_SECRET) {
  throw new Error(
    "JWT_SECRET environment variable is required but not set. " +
      "Set it to a strong random secret before starting the service."
  );
}

export const config = {
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  jwtSecret: process.env.JWT_SECRET,
  port: parseInt(process.env.PORT || "3000", 10),
  jwtExpiresIn: "1h" as const,
  sessionTtl: 3600,
} as const;
