
import express from "express";

import upload from "../middleware/uploadMiddleware.js";
import { uploadEmployeesFile } from "../controllers/uploadController.js";

import {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getMyEmployeeProfile, // NEW
} from "../controllers/employeeController.js";

import {
  bulkCreateEmployees,
  bulkUpdateEmployees,
  bulkDeleteEmployees,
} from "../controllers/bulkController.js";

import { getDashboardData } from "../controllers/dashboardController.js";

import {
  verifyToken,
  allowRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes require authentication
router.use(verifyToken);

// ==================================
// EMPLOYEE: OWN PROFILE
// ==================================

router.get(
  "/me",
  allowRoles("employee"),
  getMyEmployeeProfile
);

// ==================================
// ADMIN ONLY APIs
// ==================================

router.use(allowRoles("admin"));

// BULK OPERATIONS
router.post("/bulk", bulkCreateEmployees);
router.patch("/bulk", bulkUpdateEmployees);
router.delete("/bulk", bulkDeleteEmployees);

// EXCEL / CSV UPLOAD
router.post(
  "/upload",
  upload.single("file"),
  uploadEmployeesFile
);

// DASHBOARD
router.get("/dashboard", getDashboardData);

// EMPLOYEE CRUD
router.get("/", getEmployees);
router.get("/:id", getEmployeeById);
router.post("/", createEmployee);
router.put("/:id", updateEmployee);
router.delete("/:id", deleteEmployee);

export default router;
