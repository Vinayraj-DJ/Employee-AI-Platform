
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import pool from "../src/config/db.js";

dotenv.config();

const createAdmin = async () => {
  try {
    // Read Admin details from environment variables
    const adminName = process.env.ADMIN_SETUP_NAME;
    const adminEmail = process.env.ADMIN_SETUP_EMAIL;
    const adminPassword = process.env.ADMIN_SETUP_PASSWORD;

    // Validate environment variables
    if (!adminName || !adminEmail || !adminPassword) {
      throw new Error("Admin setup environment variables are missing.");
    }

    if (adminPassword.length < 12) {
      throw new Error("Admin password must contain at least 12 characters.");
    }

    // Check whether this email already exists
    const existingUser = await pool.query(
      "SELECT id, role FROM users WHERE LOWER(email) = LOWER($1)",
      [adminEmail.trim()]
    );

    if (existingUser.rows.length > 0) {
      console.log(
        `This email already belongs to a ${existingUser.rows[0].role} account.`
      );
      return;
    }

    // Securely hash the password
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    // Create Admin account
    await pool.query(
      `INSERT INTO users
       (name, email, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        adminName.trim(),
        adminEmail.trim().toLowerCase(),
        hashedPassword,
        "admin",
        "active",
      ]
    );

    console.log("Admin account created successfully!");

  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

createAdmin();
