import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

export interface AuthenticatedRequest extends Request {
  user?: jwt.JwtPayload;
}

export function authGuard(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!config.jwtSecret || (config.jwtSecret === "dev-secret" && process.env.NODE_ENV === "production")) {
    res.status(500).json({ error: "Server misconfiguration: JWT secret not set" });
    return;
  }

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
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
