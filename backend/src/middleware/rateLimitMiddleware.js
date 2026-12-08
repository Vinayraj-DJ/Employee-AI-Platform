
import rateLimit from "express-rate-limit";

// Limit requests to protect AI APIs
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute

  max: 10, // Maximum 10 requests per minute

  standardHeaders: "draft-8",

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many AI requests. Please try again after one minute.",
  },
});
