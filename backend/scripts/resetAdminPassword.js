
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import pool from "../src/config/db.js";

dotenv.config();

const resetAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_SETUP_EMAIL;
    const password = process.env.ADMIN_SETUP_PASSWORD;

    if (!email || !password || password.length < 12) {
      throw new Error("Check Admin email and password in .env");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `UPDATE users
       SET password_hash = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE LOWER(email) = LOWER($2)
         AND role = 'admin'`,
      [hashedPassword, email.trim()]
    );

    if (result.rowCount === 0) {
      console.log("Admin account not found. No password was changed.");
    } else {
      console.log("Admin password updated successfully!");
    }

  } catch (error) {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

resetAdminPassword();
