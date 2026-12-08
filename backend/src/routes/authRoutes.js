
import express from "express";

import {
  login,
  registerEmployee,
  resetEmployeePassword,
  changeEmployeePassword,
} from "../controllers/authController.js";

import {
  verifyToken,
  allowRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public login
router.post("/login", login);

// Admin-only employee registration
router.post(
  "/register-employee",
  verifyToken,
  allowRoles("admin"),
  registerEmployee
);

// Admin-only password reset
router.put(
  "/reset-employee-password",
  verifyToken,
  allowRoles("admin"),
  resetEmployeePassword
);

// Employee-only password change
router.put(
  "/change-password",
  verifyToken,
  allowRoles("employee"),
  changeEmployeePassword
);

export default router;
