import "dotenv/config";

const isProd = process.env.NODE_ENV === "production";

const rawSecret = process.env.JWT_SECRET;

if (isProd && (!rawSecret || rawSecret === "dev-secret")) {
  // Hard-fail at module load time so the process never starts with a bad secret
  process.stderr.write(
    "[FATAL] JWT_SECRET is missing or set to the insecure default 'dev-secret'. " +
      "Refusing to start in production.\n"
  );
  process.exit(1);
}

export const config = {
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  // Non-production environments keep the dev-secret fallback for convenience.
  // Production will have already exited above if the secret is absent/default.
  jwtSecret: rawSecret || "dev-secret",
  port: parseInt(process.env.PORT || "3000", 10),
  jwtExpiresIn: "1h" as const,
  sessionTtl: 3600,
} as const;
