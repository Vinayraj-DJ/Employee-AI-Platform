
import pool from "../config/db.js";

export const getDashboardStats = async (req, res) => {
  try {
    // 1. Total employees
    const totalResult = await pool.query(`
      SELECT COUNT(*) AS count
      FROM employees
    `);

    // 2. Active employees
    const activeResult = await pool.query(`
      SELECT COUNT(*) AS count
      FROM employees
      WHERE status = 'Active'
    `);

    // 3. Total departments
    const departmentResult = await pool.query(`
      SELECT COUNT(DISTINCT department) AS count
      FROM employees
    `);

    // 4. New hires in current month
    const newHiresResult = await pool.query(`
      SELECT COUNT(*) AS count
      FROM employees
      WHERE joining_date >= DATE_TRUNC('month', CURRENT_DATE)
        AND joining_date < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
    `);

    // 5. Department-wise employee distribution
    const departmentsResult = await pool.query(`
      SELECT
        department AS name,
        COUNT(*)::int AS value
      FROM employees
      GROUP BY department
      ORDER BY department
    `);

    // 6. Recently added employees
    const recentEmployeesResult = await pool.query(`
      SELECT
        name,
        email,
        department,
        status
      FROM employees
      ORDER BY created_at DESC, id DESC
      LIMIT 5
    `);

    // 7. Monthly new hires based on joining_date
    // Shows the current month and previous 6 months
    const growthResult = await pool.query(`
      SELECT
        TO_CHAR(months.month, 'Mon YYYY') AS month,
        COUNT(e.id)::int AS employees
      FROM GENERATE_SERIES(
        DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '6 months',
        DATE_TRUNC('month', CURRENT_DATE),
        INTERVAL '1 month'
      ) AS months(month)

      LEFT JOIN employees e
        ON DATE_TRUNC('month', e.joining_date) = months.month

      GROUP BY months.month
      ORDER BY months.month
    `);

    // 8. Send dashboard data
    res.status(200).json({
      success: true,

      statistics: {
        totalEmployees: Number(totalResult.rows[0].count),
        activeEmployees: Number(activeResult.rows[0].count),
        departments: Number(departmentResult.rows[0].count),
        newHires: Number(newHiresResult.rows[0].count),
      },

      departmentData: departmentsResult.rows,

      growthData: growthResult.rows,

      recentEmployees: recentEmployeesResult.rows,
    });

  } catch (error) {
    console.error("Dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load dashboard data",
    });
  }
};

// Keep the existing route import working
export const getDashboardData = getDashboardStats;
