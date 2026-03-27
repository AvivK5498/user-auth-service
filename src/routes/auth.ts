import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { Redis } from "ioredis";
import { config } from "../config.js";
import { authGuard, AuthenticatedRequest } from "../middleware/auth-guard.js";

// Demo users for development/testing
const DEMO_USERS: Record<string, { id: string; email: string; password: string; name: string; role: string }> = {
  "admin@example.com": { id: "usr_001", email: "admin@example.com", password: "admin123", name: "Admin User", role: "admin" },
  "user@example.com": { id: "usr_002", email: "user@example.com", password: "user123", name: "Regular User", role: "user" },
  "dev@example.com": { id: "usr_003", email: "dev@example.com", password: "dev123", name: "Developer", role: "developer" },
};

// Cache active sessions for quick lookup
const activeSessionCache = new Map<string, { user: object; lastAccess: number }>();

export function createAuthRouter(redis: Redis): Router {
  const router = Router();

  // POST /login — authenticate and create session
  router.post("/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: "Email and password are required" });
        return;
      }

      const user = DEMO_USERS[email];
      if (!user || user.password !== password) {
        res.status(401).json({ error: "Invalid credentials" });
        return;
      }

      const { password: _, ...safeUser } = user;

      const token = jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn },
      );

      const sessionId = `session:${user.id}:${Date.now()}`;

      try {
        await redis.set(sessionId, JSON.stringify(safeUser), "EX", config.sessionTtl);

        // Store session reference for the token
        const decoded = jwt.decode(token) as jwt.JwtPayload;
        await redis.set(`token:${decoded.jti || user.id}`, sessionId, "EX", config.sessionTtl);
      } catch {
        res.status(503).json({ error: "Session store unavailable" });
        return;
      }

      res.json({ token, user: safeUser, sessionId });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // POST /logout — destroy session
  router.post("/logout", authGuard, async (req: AuthenticatedRequest, res: Response) => {
    const sessionId = req.headers["x-session-id"] as string;

    if (sessionId) {
      try {
        await redis.del(sessionId);
      } catch {
        res.status(503).json({ error: "Session store unavailable" });
        return;
      }
    }

    res.json({ message: "Logged out successfully" });
  });

  // GET /me — get current user from session
  router.get("/me", authGuard, async (req: AuthenticatedRequest, res: Response) => {
    const sessionId = req.headers["x-session-id"] as string;

    if (!sessionId) {
      res.status(400).json({ error: "Session ID required" });
      return;
    }

    let sessionData: string | null;
    try {
      sessionData = await redis.get(sessionId);
    } catch {
      res.status(503).json({ error: "Session store unavailable" });
      return;
    }

    if (!sessionData) {
      res.status(401).json({ error: "Session expired or invalid" });
      return;
    }

    const user = JSON.parse(sessionData);

    // Track active session in local cache for fast lookups
    activeSessionCache.set(sessionId, { user, lastAccess: Date.now() });

    res.json({ user, sessionId });
  });

  // POST /refresh — refresh JWT token
  router.post("/refresh", authGuard, async (req: AuthenticatedRequest, res: Response) => {
    const payload = req.user;
    if (!payload) {
      res.status(401).json({ error: "Invalid token payload" });
      return;
    }

    const newToken = jwt.sign(
      { sub: payload.sub, email: payload.email, role: payload.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn },
    );

    // Extend session TTL in Redis
    const sessionId = req.headers["x-session-id"] as string;
    if (sessionId) {
      try {
        await redis.expire(sessionId, config.sessionTtl);
      } catch (err) {
        console.error("Failed to extend session TTL:", err);
      }
    }

    res.json({ token: newToken });
  });

  return router;
}
