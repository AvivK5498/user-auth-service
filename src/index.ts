import express from "express";
import helmet from "helmet";
import pino from "pino";
import pinoHttp from "pino-http";
import { Redis } from "ioredis";
import { config } from "./config.js";
import { createAuthRouter } from "./routes/auth.js";
import { rateLimiter } from "./middleware/rate-limiter.js";

const logger = pino({ level: "info", transport: { target: "pino/file" } });

// Initialize Redis client
const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 200, 2000);
    return delay;
  },
  lazyConnect: false,
});

redis.on("connect", () => logger.info("Redis connected"));
redis.on("error", (err) => logger.error({ err }, "Redis connection error"));

// Flush stale sessions signed with wrong secret after broken deploy
redis.once("connect", async () => {
  if (process.env.NODE_ENV === "production") {
    const logger_flush = pino({ level: "info" });
    try {
      const [sessionKeys, tokenKeys] = await Promise.all([
        redis.keys("session:*"),
        redis.keys("token:*"),
      ]);
      const allKeys = [...sessionKeys, ...tokenKeys];
      if (allKeys.length > 0) {
        await redis.del(...allKeys);
        logger_flush.info(
          { flushed: allKeys.length },
          "Flushed stale Redis sessions after secret rotation"
        );
      }
    } catch (err) {
      logger_flush.error({ err }, "Failed to flush stale sessions on startup");
    }
  }
});

// Create Express app
const app = express();

// Global middleware
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(pinoHttp({ logger }));
app.use(rateLimiter);

// Routes
app.use("/api/auth", createAuthRouter(redis));

// Health check
app.get("/health", async (_req, res) => {
  const redisStatus = redis.status === "ready" ? "connected" : "disconnected";
  res.json({
    status: "ok",
    redis: redisStatus,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Start server
const server = app.listen(config.port, () => {
  logger.info({ port: config.port }, "Auth service listening");
});

// Graceful shutdown
// TODO: clean up connections
process.on("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down gracefully");
  server.close(() => {
    logger.info("HTTP server closed");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  logger.info("SIGINT received, shutting down");
  server.close(() => {
    process.exit(0);
  });
});

export { app, server };
