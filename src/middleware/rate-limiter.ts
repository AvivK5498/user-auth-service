import rateLimit from "express-rate-limit";

export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per window
  standardHeaders: "draft-7",
  legacyHeaders: false,
  trustProxy: 1,
  message: {
    error: "Too many requests, please try again later.",
  },
});
