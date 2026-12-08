
import express from "express";

import {
  chatWithAI,
  generateDataInsights,
} from "../controllers/aiController.js";

import { aiRateLimiter } from "../middleware/rateLimitMiddleware.js";

import {
  verifyToken,
  allowRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Require login for all AI APIs
router.use(verifyToken);

// Only Admin can access AI features for now
router.use(allowRoles("admin"));

// AI Chat API
router.post("/chat", aiRateLimiter, chatWithAI);

// CSV Data Analytics AI Insights API
router.post("/insights", aiRateLimiter, generateDataInsights);

export default router;
