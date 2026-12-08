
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
  "https://frontend-ecru-pi-10.vercel.app",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.error("Blocked CORS origin:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Handle preflight requests
app.options(/.*/, cors());

// ==================================
// BODY PARSING
// ==================================

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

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
// DATABASE HEALTH CHECK
// ==================================

app.get("/api/health/db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    console.log("PostgreSQL connection successful");

    return res.status(200).json({
      success: true,
      message: "PostgreSQL connected successfully",
      databaseTime: result.rows[0].now,
    });
  } catch (error) {
    // Detailed error for Render logs
    console.error("Database connection error:", error);

    return res.status(500).json({
      success: false,
      message: "Database connection failed",
      errorCode: error.code || "UNKNOWN",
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

  if (res.headersSent) {
    return next(error);
  }

  return res.status(error.status || 500).json({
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
