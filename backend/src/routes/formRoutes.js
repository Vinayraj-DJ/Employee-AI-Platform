
import express from "express";

import { getEmployeeForm } from "../controllers/formController.js";

import {
  verifyToken,
  allowRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Require login and Admin role
router.use(verifyToken);
router.use(allowRoles("admin"));

// Employee dynamic form configuration
router.get("/employee", getEmployeeForm);

export default router;
