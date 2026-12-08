
import pool from "../config/db.js";

// GET ALL EMPLOYEES


export const getEmployees = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const offset = (page - 1) * limit;

    // Read filters from URL
    const { name, department, status, joining_date } = req.query;

    // Read sorting options
    const sortBy = req.query.sortBy || "id";
    const order = (req.query.order || "DESC").toUpperCase();

    // Only allow these sorting columns
    const allowedSortColumns = {
      name: "name",
      joining_date: "joining_date",
      status: "status",
      department: "department",
      id: "id",
    };

    if (!allowedSortColumns[sortBy] || !["ASC", "DESC"].includes(order)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sorting options",
      });
    }

    // Build WHERE conditions safely
    const conditions = [];
    const values = [];

   
if (name && name.trim()) {
  values.push(`%${name.trim()}%`);

  conditions.push(`
    (
      name ILIKE $${values.length}
      OR employee_code ILIKE $${values.length}
    )
  `);
}


    if (department && department.trim()) {
      values.push(department.trim());
      conditions.push(`department = $${values.length}`);
    }

    if (status && status.trim()) {
      values.push(status.trim());
      conditions.push(`status = $${values.length}`);
    }

    if (joining_date && joining_date.trim()) {
      values.push(joining_date.trim());
      conditions.push(`joining_date = $${values.length}::date`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    // Fetch filtered and paginated employees
    const employeeValues = [...values, limit, offset];

    const employeesQuery = `
      SELECT *
      FROM employees
      ${whereClause}
      ORDER BY ${allowedSortColumns[sortBy]} ${order}
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `;

    const employeesResult = await pool.query(
      employeesQuery,
      employeeValues
    );

    // Count matching records
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM employees ${whereClause}`,
      values
    );

    const totalEmployees = Number(countResult.rows[0].count);
    const totalPages = Math.ceil(totalEmployees / limit);

    res.status(200).json({
      success: true,
      employees: employeesResult.rows,
      pagination: {
        totalEmployees,
        totalPages,
        currentPage: page,
        pageSize: limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
      filters: {
        name: name || "",
        department: department || "",
        status: status || "",
        joining_date: joining_date || "",
      },
      sorting: {
        sortBy,
        order,
      },
    });
  } catch (error) {
    console.error("Get employees error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch employees",
    });
  }
};



// GET EMPLOYEE BY ID
export const getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
    }

    const result = await pool.query(
      "SELECT * FROM employees WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    res.status(200).json({
      success: true,
      employee: result.rows[0],
    });
  } catch (error) {
    console.error("Get employee error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch employee",
    });
  }
};

// CREATE EMPLOYEE
export const createEmployee = async (req, res) => {
  try {
    const {
      employee_code,
      name,
      email,
      department,
      designation,
      joining_date,
      status,
    } = req.body;

    if (
      !employee_code?.trim() ||
      !name?.trim() ||
      !email?.trim() ||
      !department?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Employee code, name, email and department are required",
      });
    }

    const allowedStatuses = ["Active", "Inactive", "On Leave"];

    const employeeStatus = status || "Active";

    if (!allowedStatuses.includes(employeeStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee status",
      });
    }

    const result = await pool.query(
      `INSERT INTO employees
       (employee_code, name, email, department, designation, joining_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        employee_code.trim(),
        name.trim(),
        email.trim().toLowerCase(),
        department.trim(),
        designation?.trim() || null,
        joining_date || null,
        employeeStatus,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Employee created successfully",
      employee: result.rows[0],
    });
  } catch (error) {
    console.error("Create employee error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Employee code or email already exists",
      });
    }

    if (error.code === "23514") {
      return res.status(400).json({
        success: false,
        message: "Employee data violates a database constraint",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create employee",
    });
  }
};

// UPDATE EMPLOYEE
export const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
    }

    const {
      employee_code,
      name,
      email,
      department,
      designation,
      joining_date,
      status,
    } = req.body;

    const allowedStatuses = ["Active", "Inactive", "On Leave"];

    if (
      !employee_code?.trim() ||
      !name?.trim() ||
      !email?.trim() ||
      !department?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Employee code, name, email and department are required",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee status",
      });
    }

    const result = await pool.query(
      `UPDATE employees
       SET employee_code = $1,
           name = $2,
           email = $3,
           department = $4,
           designation = $5,
           joining_date = $6,
           status = $7,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [
        employee_code.trim(),
        name.trim(),
        email.trim().toLowerCase(),
        department.trim(),
        designation?.trim() || null,
        joining_date || null,
        status,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Employee updated successfully",
      employee: result.rows[0],
    });
  } catch (error) {
    console.error("Update employee error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Employee code or email already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to update employee",
    });
  }
};

// DELETE EMPLOYEE
export const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
    }

    const result = await pool.query(
      "DELETE FROM employees WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Employee deleted successfully",
      employee: result.rows[0],
    });
  } catch (error) {
    console.error("Delete employee error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to delete employee",
    });
  }
};





// =====================================
// GET LOGGED-IN EMPLOYEE PROFILE
// =====================================
export const getMyEmployeeProfile = async (req, res) => {
  try {
    // Get email from the authenticated user
    const userEmail = req.user.email;

    const result = await pool.query(
      `SELECT
          id,
          employee_code,
          name,
          email,
          department,
          designation,
          joining_date,
          status
       FROM employees
       WHERE LOWER(email) = LOWER($1)`,
      [userEmail]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Employee profile not found. Contact your administrator.",
      });
    }

    return res.status(200).json({
      success: true,
      employee: result.rows[0],
    });
  } catch (error) {
    console.error("Get my employee profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch employee profile",
    });
  }
};
