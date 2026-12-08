
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import pool from "./config/db.js";

import employeeRoutes from "./routes/employeeRoutes.js";
import formRoutes from "./routes/formRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import pdfRoutes from "./routes/pdfRoutes.js";
import imageRoutes from "./routes/imageRoutes.js";
import authRoutes from "./routes/authRoutes.js";

// Load environment variables
dotenv.config();

const app = express();

// ==================================
// CORS CONFIGURATION
// ==================================

const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an origin (e.g. Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// ==================================
// BODY PARSING MIDDLEWARE
// ==================================

app.use(express.json({ limit: "10mb" }));

// ==================================
// WELCOME API
// ==================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Employee AI Backend is Running!",
  });
});

// ==================================
// DATABASE HEALTH API
// ==================================

app.get("/api/health/db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.status(200).json({
      success: true,
      message: "PostgreSQL connected successfully",
      databaseTime: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database connection error:", error.message);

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

// ==================================
// GLOBAL ERROR HANDLER
// ==================================

app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(error.status || 500).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
});

// ==================================
// SERVER CONFIGURATION
// ==================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Employee AI Backend running on port ${PORT}`);
});
