
import express from "express";

import imageUpload from "../middleware/imageUploadMiddleware.js";
import { analyzeImage } from "../controllers/imageController.js";
import { aiRateLimiter } from "../middleware/rateLimitMiddleware.js";

import {
  verifyToken,
  allowRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Require login
router.use(verifyToken);

// Only Admin can access image analysis
router.use(allowRoles("admin"));

// Image Analysis API
router.post(
  "/analyze",
  aiRateLimiter,
  imageUpload.single("image"),
  analyzeImage
);

export default router;
