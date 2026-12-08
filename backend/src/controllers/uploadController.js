
import XLSX from "xlsx";
import pool from "../config/db.js";

const MAX_RECORDS = 10000;
const BATCH_SIZE = 1000;

const allowedStatuses = ["Active", "Inactive", "On Leave"];

function normalizeHeader(header) {
  return String(header)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}


function convertDate(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  // Handle Excel Date objects without UTC conversion
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  // Handle CSV text dates
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return value;
  }

  throw new Error("Date must use YYYY-MM-DD format");
}


function validateRow(row, rowNumber) {
  const employee = {
    employee_code: String(row.employee_code || "").trim(),
    name: String(row.name || "").trim(),
    email: String(row.email || "").trim(),
    department: String(row.department || "").trim(),
    designation: String(row.designation || "").trim() || null,
    joining_date: null,
    status: String(row.status || "Active").trim(),
  };

  const errors = [];

  if (!employee.employee_code) {
    errors.push("Employee code is required");
  }

  if (!employee.name) {
    errors.push("Name is required");
  }

  if (
    !employee.email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.email)
  ) {
    errors.push("Valid email is required");
  }

  if (!employee.department) {
    errors.push("Department is required");
  }

  if (!allowedStatuses.includes(employee.status)) {
    errors.push("Invalid status");
  }

  try {
    employee.joining_date = convertDate(row.joining_date);
  } catch (error) {
    errors.push(error.message);
  }

  return {
    valid: errors.length === 0,
    employee,
    errors: errors.map((message) => ({
      row: rowNumber,
      message,
    })),
  };
}

export const uploadEmployeesFile = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please upload an Excel or CSV file",
    });
  }

  let client;

  try {
    // Read uploaded Excel or CSV file
    const workbook = XLSX.read(req.file.buffer, {
      type: "buffer",
      cellDates: true,
    });

    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      return res.status(400).json({
        success: false,
        message: "The uploaded file has no worksheet",
      });
    }

    const worksheet = workbook.Sheets[firstSheetName];

    const rawRows = XLSX.utils.sheet_to_json(worksheet, {
      defval: "",
      raw: true,
    });

    if (rawRows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "The uploaded file has no employee records",
      });
    }

    if (rawRows.length > MAX_RECORDS) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${MAX_RECORDS} records are allowed`,
      });
    }

    // Normalize spreadsheet column names
    const rows = rawRows.map((rawRow) => {
      const normalizedRow = {};

      for (const [key, value] of Object.entries(rawRow)) {
        normalizedRow[normalizeHeader(key)] = value;
      }

      return normalizedRow;
    });

    const validEmployees = [];
    const errors = [];

    rows.forEach((row, index) => {
      const result = validateRow(row, index + 2);

      if (result.valid) {
        validEmployees.push(result.employee);
      } else {
        errors.push(...result.errors);
      }
    });

    if (validEmployees.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid employee records found",
        totalReceived: rows.length,
        invalidCount: errors.length > 0
          ? new Set(errors.map((item) => item.row)).size
          : rows.length,
        errors: errors.slice(0, 100),
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");

    let insertedCount = 0;

    // Insert records in batches
    for (
      let start = 0;
      start < validEmployees.length;
      start += BATCH_SIZE
    ) {
      const batch = validEmployees.slice(
        start,
        start + BATCH_SIZE
      );

      const values = [];

      const placeholders = batch.map((employee, index) => {
        const offset = index * 7;

        values.push(
          employee.employee_code,
          employee.name,
          employee.email,
          employee.department,
          employee.designation,
          employee.joining_date,
          employee.status
        );

        return `(
          $${offset + 1},
          $${offset + 2},
          $${offset + 3},
          $${offset + 4},
          $${offset + 5},
          $${offset + 6},
          $${offset + 7}
        )`;
      });

      const query = `
        INSERT INTO employees (
          employee_code,
          name,
          email,
          department,
          designation,
          joining_date,
          status
        )
        VALUES ${placeholders.join(",")}
        ON CONFLICT DO NOTHING
        RETURNING id
      `;

      const result = await client.query(query, values);

      insertedCount += result.rowCount;
    }

    await client.query("COMMIT");

    const duplicateCount = validEmployees.length - insertedCount;

    return res.status(200).json({
      success: true,
      message: "File upload and employee import completed",
      totalReceived: rows.length,
      insertedCount,
      duplicateCount,
      invalidCount: new Set(errors.map((item) => item.row)).size,
      errors: errors.slice(0, 100),
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    console.error("File upload error:", error.message);

    return res.status(500).json({
      success: false,
      message: "File processing failed",
      error: error.message,
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};
