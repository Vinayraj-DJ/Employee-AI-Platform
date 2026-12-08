
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import pool from "./config/db.js";

import employeeRoutes from "./routes/employeeRoutes.js";
import formRoutes from "./routes/formRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import pdfRoutes from "./routes/pdfRoutes.js";
import imageRoutes from "./routes/imageRoutes.js";

// NEW: Authentication routes
import authRoutes from "./routes/authRoutes.js";

dotenv.config();

const app = express();

// CORS configuration
app.use(cors({
  origin: "http://localhost:5173",
}));

// JSON middleware
app.use(express.json({ limit: "10mb" }));

// Welcome API
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Employee AI Backend is Running!",
  });
});

// Database health API
app.get("/api/health/db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.status(200).json({
      success: true,
      message: "PostgreSQL connected successfully",
      databaseTime: result.rows[0].now,
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// ==================================
// AUTHENTICATION APIs
// ==================================
app.use("/api/auth", authRoutes);

// ==================================
// EMPLOYEE APIs
// ==================================
app.use("/api/employees", employeeRoutes);

// ==================================
// DYNAMIC FORM APIs
// ==================================
app.use("/api/forms", formRoutes);

// ==================================
// AI CHAT APIs
// ==================================
app.use("/api/ai", aiRoutes);

// ==================================
// PDF ANALYSIS APIs
// ==================================
app.use("/api/pdf", pdfRoutes);

// ==================================
// IMAGE ANALYSIS APIs
// ==================================
app.use("/api/image", imageRoutes);

// Server configuration
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Employee AI Backend running on port ${PORT}`);
});
