
import express from "express";

import pdfUpload from "../middleware/pdfUploadMiddleware.js";
import { analyzePDF } from "../controllers/pdfController.js";
import { aiRateLimiter } from "../middleware/rateLimitMiddleware.js";

import {
  verifyToken,
  allowRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Require login
router.use(verifyToken);

// Only Admin can access PDF analysis
router.use(allowRoles("admin"));

// PDF Analysis API
router.post(
  "/analyze",
  aiRateLimiter,
  pdfUpload.single("pdf"),
  analyzePDF
);

export default router;
