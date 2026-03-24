import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import pino from "pino";
import { config } from "../config.js";

const logger = pino({ level: "info", transport: { target: "pino/file" } });

export interface AuthenticatedRequest extends Request {
  user?: jwt.JwtPayload;
}

export function authGuard(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or malformed Authorization header" });
    return;
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    req.user = decoded;
    next();
  } catch (err) {
    logger.warn({ err, ip: req.ip, path: req.path }, "JWT verification failed");
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
