
import pool from "../config/db.js";

const BATCH_SIZE = 1000;
const MAX_RECORDS = 10000;

const allowedStatuses = ["Active", "Inactive", "On Leave"];

// Validate one employee record
function validateEmployee(employee, index) {
  const errors = [];

  if (!employee || typeof employee !== "object" || Array.isArray(employee)) {
    return {
      valid: false,
      errors: [`Row ${index + 1}: Invalid employee object`],
    };
  }

  const requiredFields = [
    "employee_code",
    "name",
    "email",
    "department",
  ];

  for (const field of requiredFields) {
    if (
      typeof employee[field] !== "string" ||
      !employee[field].trim()
    ) {
      errors.push(`${field} is required`);
    }
  }

  const email = typeof employee.email === "string"
    ? employee.email.trim().toLowerCase()
    : "";

  if (
    email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    errors.push("Invalid email format");
  }

  const status = employee.status || "Active";

  if (!allowedStatuses.includes(status)) {
    errors.push("Invalid employee status");
  }

  const joiningDate = employee.joining_date || null;

  if (joiningDate !== null) {
    const validDate =
      typeof joiningDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(joiningDate) &&
      !Number.isNaN(Date.parse(`${joiningDate}T00:00:00Z`)) &&
      new Date(`${joiningDate}T00:00:00Z`)
        .toISOString()
        .startsWith(joiningDate);

    if (!validDate) {
      errors.push("Joining date must be a valid YYYY-MM-DD date");
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors: errors.map((error) => `Row ${index + 1}: ${error}`),
    };
  }

  return {
    valid: true,
    data: {
      employee_code: employee.employee_code.trim(),
      name: employee.name.trim(),
      email,
      department: employee.department.trim(),
      designation:
        typeof employee.designation === "string"
          ? employee.designation.trim() || null
          : null,
      joining_date: joiningDate,
      status,
    },
  };
}

// BULK INSERT EMPLOYEES
export const bulkCreateEmployees = async (req, res) => {
  const employees = req.body.employees;

  if (!Array.isArray(employees) || employees.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Please provide an employees array",
    });
  }

  if (employees.length > MAX_RECORDS) {
    return res.status(400).json({
      success: false,
      message: `Maximum ${MAX_RECORDS} records are allowed per request`,
    });
  }

  const validEmployees = [];
  const invalidRows = [];

  // Validate all records before database insertion
  employees.forEach((employee, index) => {
    const result = validateEmployee(employee, index);

    if (result.valid) {
      validEmployees.push(result.data);
    } else {
      invalidRows.push(...result.errors);
    }
  });

  if (validEmployees.length === 0) {
    return res.status(400).json({
      success: false,
      message: "No valid employee records found",
      invalidCount: invalidRows.length,
      errors: invalidRows.slice(0, 100),
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    let insertedCount = 0;

    // Divide records into batches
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
      const placeholders = [];

      batch.forEach((employee, index) => {
        const offset = index * 7;

        placeholders.push(
          `($${offset + 1}, $${offset + 2}, $${offset + 3},
            $${offset + 4}, $${offset + 5}, $${offset + 6},
            $${offset + 7})`
        );

        values.push(
          employee.employee_code,
          employee.name,
          employee.email,
          employee.department,
          employee.designation,
          employee.joining_date,
          employee.status
        );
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
        VALUES ${placeholders.join(", ")}
        ON CONFLICT DO NOTHING
        RETURNING id
      `;

      const result = await client.query(query, values);

      insertedCount += result.rowCount;
    }

    await client.query("COMMIT");

    const duplicateCount = validEmployees.length - insertedCount;

    res.status(201).json({
      success: true,
      message: "Bulk employee insertion completed",

      totalReceived: employees.length,
      insertedCount,
      duplicateCount,
      invalidCount: employees.length - validEmployees.length,

      errors: invalidRows.slice(0, 100),
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Bulk insertion error:", error.message);

    res.status(500).json({
      success: false,
      message: "Bulk insertion failed. No records were committed.",
    });

  } finally {
    client.release();
  }
};









// // BULK UPDATE EMPLOYEES
// export const bulkUpdateEmployees = async (req, res) => {
//   try {
//     const { ids, updates } = req.body;

//     // Validate IDs
//     if (
//       !Array.isArray(ids) ||
//       ids.length === 0 ||
//       ids.length > MAX_RECORDS
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Provide between 1 and 10000 employee IDs",
//       });
//     }

//     const uniqueIds = [...new Set(ids)];

//     if (
//       uniqueIds.some(
//         (id) => !Number.isSafeInteger(id) || id <= 0
//       )
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "All employee IDs must be positive integers",
//       });
//     }

//     if (
//       !updates ||
//       typeof updates !== "object" ||
//       Array.isArray(updates)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Provide valid update fields",
//       });
//     }

//     // Only these columns can be updated
//     const allowedFields = [
//       "name",
//       "department",
//       "designation",
//       "status",
//     ];

//     const fields = Object.keys(updates).filter((field) =>
//       allowedFields.includes(field)
//     );

//     if (fields.length === 0 || fields.length !== Object.keys(updates).length) {
//       return res.status(400).json({
//         success: false,
//         message: "Provide only supported update fields",
//       });
//     }

//     if (
//       updates.status &&
//       !allowedStatuses.includes(updates.status)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid employee status",
//       });
//     }

//     for (const field of fields) {
//       const value = updates[field];

//       if (
//         typeof value !== "string" ||
//         !value.trim()
//       ) {
//         return res.status(400).json({
//           success: false,
//           message: `${field} must be a non-empty string`,
//         });
//       }
//     }

//     const values = [];
//     const setClauses = [];

//     fields.forEach((field, index) => {
//       values.push(updates[field].trim());
//       setClauses.push(`${field} = $${index + 1}`);
//     });

//     values.push(uniqueIds);

//     const idPlaceholder = `$${values.length}`;

//     const query = `
//       UPDATE employees
//       SET ${setClauses.join(", ")},
//           updated_at = CURRENT_TIMESTAMP
//       WHERE id = ANY(${idPlaceholder}::int[])
//       RETURNING id
//     `;

//     const result = await pool.query(query, values);

//     res.status(200).json({
//       success: true,
//       message: "Bulk update completed",
//       requestedCount: uniqueIds.length,
//       updatedCount: result.rowCount,
//       notFoundCount: uniqueIds.length - result.rowCount,
//       updatedIds: result.rows.map((row) => row.id),
//     });

//   } catch (error) {
//     console.error("Bulk update error:", error.message);

//     res.status(500).json({
//       success: false,
//       message: "Bulk update failed",
//     });
//   }
// };


// // BULK DELETE EMPLOYEES
// export const bulkDeleteEmployees = async (req, res) => {
//   try {
//     const { ids } = req.body;

//     if (
//       !Array.isArray(ids) ||
//       ids.length === 0 ||
//       ids.length > MAX_RECORDS
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Provide between 1 and 10000 employee IDs",
//       });
//     }

//     const uniqueIds = [...new Set(ids)];

//     if (
//       uniqueIds.some(
//         (id) => !Number.isSafeInteger(id) || id <= 0
//       )
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "All employee IDs must be positive integers",
//       });
//     }

//     const result = await pool.query(
//       `DELETE FROM employees
//        WHERE id = ANY($1::int[])
//        RETURNING id`,
//       [uniqueIds]
//     );

//     res.status(200).json({
//       success: true,
//       message: "Bulk delete completed",
//       requestedCount: uniqueIds.length,
//       deletedCount: result.rowCount,
//       notFoundCount: uniqueIds.length - result.rowCount,
//       deletedIds: result.rows.map((row) => row.id),
//     });

//   } catch (error) {
//     console.error("Bulk delete error:", error.message);

//     res.status(500).json({
//       success: false,
//       message: "Bulk delete failed",
//     });
//   }
// };







const allowedUpdateFields = [
  "department",
  "designation",
  "status",
];

// BULK UPDATE EMPLOYEES
export const bulkUpdateEmployees = async (req, res) => {
  try {
    const { ids, updates } = req.body;

    // Validate employee IDs
    if (
      !Array.isArray(ids) ||
      ids.length === 0 ||
      ids.length > 10000
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide between 1 and 10000 employee IDs",
      });
    }

    if (
      !ids.every(
        (id) => Number.isSafeInteger(id) && id > 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "All employee IDs must be positive integers",
      });
    }

    // Remove duplicate IDs
    const uniqueIds = [...new Set(ids)];

    if (
      !updates ||
      typeof updates !== "object" ||
      Array.isArray(updates)
    ) {
      return res.status(400).json({
        success: false,
        message: "Updates must be an object",
      });
    }

    // Allow only approved fields
    const fields = Object.keys(updates);

    if (
      fields.length === 0 ||
      fields.some(
        (field) => !allowedUpdateFields.includes(field)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid update fields",
      });
    }

    if (
      updates.department !== undefined &&
      (typeof updates.department !== "string" ||
        !updates.department.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Department must be a non-empty string",
      });
    }

    if (
      updates.designation !== undefined &&
      updates.designation !== null &&
      typeof updates.designation !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Designation must be a string",
      });
    }

    const allowedStatuses = [
      "Active",
      "Inactive",
      "On Leave",
    ];

    if (
      updates.status !== undefined &&
      !allowedStatuses.includes(updates.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee status",
      });
    }

    // Build safe SQL using an allowlist of column names
    const values = [];
    const setClauses = fields.map((field, index) => {
      values.push(
        typeof updates[field] === "string"
          ? updates[field].trim()
          : updates[field]
      );

      return `${field} = $${index + 1}`;
    });

    values.push(uniqueIds);

    const idPlaceholder = `$${values.length}`;

    const query = `
      UPDATE employees
      SET ${setClauses.join(", ")},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ANY(${idPlaceholder}::int[])
      RETURNING id, employee_code, name, department, designation, status
    `;

    const result = await pool.query(query, values);

    res.status(200).json({
      success: true,
      message: "Bulk update completed",
      requestedCount: uniqueIds.length,
      updatedCount: result.rowCount,
      notFoundCount: uniqueIds.length - result.rowCount,
      employees: result.rows,
    });

  } catch (error) {
    console.error("Bulk update error:", error.message);

    res.status(500).json({
      success: false,
      message: "Bulk update failed",
    });
  }
};


// BULK DELETE EMPLOYEES
export const bulkDeleteEmployees = async (req, res) => {
  try {
    const { ids } = req.body;

    if (
      !Array.isArray(ids) ||
      ids.length === 0 ||
      ids.length > 10000
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide between 1 and 10000 employee IDs",
      });
    }

    if (
      !ids.every(
        (id) => Number.isSafeInteger(id) && id > 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "All employee IDs must be positive integers",
      });
    }

    const uniqueIds = [...new Set(ids)];

    const result = await pool.query(
      `DELETE FROM employees
       WHERE id = ANY($1::int[])
       RETURNING id, employee_code, name`,
      [uniqueIds]
    );

    res.status(200).json({
      success: true,
      message: "Bulk delete completed",
      requestedCount: uniqueIds.length,
      deletedCount: result.rowCount,
      notFoundCount: uniqueIds.length - result.rowCount,
      deletedEmployees: result.rows,
    });

  } catch (error) {
    console.error("Bulk delete error:", error.message);

    res.status(500).json({
      success: false,
      message: "Bulk delete failed",
    });
  }
};
