
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import {
  Users,
  UserCheck,
  Building2,
  UserPlus,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";

import Card from "../../components/common/Card";
import styles from "./Dashboard.module.css";
import { useAuth } from "../../context/AuthContext";

const COLORS = ["#6254e7", "#22c55e", "#f59e0b", "#3b82f6", "#ec4899"];

function Dashboard() {
  // Get JWT token from AuthContext
  const { token } = useAuth();

  // Store dashboard API data
  const [dashboardData, setDashboardData] = useState(null);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard data from backend
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        // Check whether token exists
        if (!token) {
          throw new Error("Please login first.");
        }

        // Send JWT token to backend
        const response = await fetch(
          "https://employee-ai-platform.onrender.com/api/employees/dashboard",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load dashboard");
        }

        setDashboardData(data);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
        setError(err.message || "Unable to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  // Loading screen
  if (loading) {
    return (
      <div className={styles.message}>
        Loading dashboard data...
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className={styles.errorMessage}>
        {error}
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className={styles.message}>
        No dashboard data available.
      </div>
    );
  }

  // Read actual statistics safely
  const stats = dashboardData.statistics || {};

  const totalEmployees = Number(
    stats.total_employees ?? stats.totalEmployees ?? 0
  );

  const activeEmployees = Number(
    stats.active_employees ?? stats.activeEmployees ?? 0
  );

  const totalDepartments = Number(
    stats.total_departments ?? stats.departments ?? 0
  );

  const newHires = Number(
    stats.new_hires ?? stats.newHires ?? 0
  );

  // Prepare dynamic monthly growth data
  const growthData = (
    dashboardData.growth ||
    dashboardData.growthData ||
    []
  ).map((item) => ({
    month: item.month,
    employees: Number(item.employees || 0),
  }));

  // Prepare dynamic department data
  const departmentData = (
    dashboardData.departments ||
    dashboardData.departmentData ||
    []
  ).map((item) => ({
    name: item.name || item.department,
    value: Number(item.value ?? item.count ?? 0),
  }));

  const departmentTotal = departmentData.reduce(
    (total, item) => total + item.value,
    0
  );

  // Prepare department percentages
  const departmentPercentages = departmentData.map((item) => ({
    ...item,
    percentage:
      departmentTotal > 0
        ? Math.round((item.value / departmentTotal) * 100)
        : 0,
  }));

  // Actual statistics for cards
  const statistics = [
    {
      title: "Total Employees",
      value: totalEmployees.toLocaleString("en-IN"),
      icon: Users,
      color: "purple",
    },
    {
      title: "Active Employees",
      value: activeEmployees.toLocaleString("en-IN"),
      icon: UserCheck,
      color: "green",
    },
    {
      title: "Departments",
      value: totalDepartments.toLocaleString("en-IN"),
      icon: Building2,
      color: "orange",
    },
    {
      title: "New Hires This Month",
      value: newHires.toLocaleString("en-IN"),
      icon: UserPlus,
      color: "blue",
    },
  ];

  // Latest employees from database
  const employees = dashboardData.recentEmployees || [];

  return (
    <div className={styles.dashboard}>

      {/* Page Heading */}
      <div className={styles.pageHeading}>
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back! Here is your employee overview.</p>
        </div>

        <span className={styles.dateLabel}>
          Live Database Data
        </span>
      </div>

      {/* Statistics Cards */}
      <div className={styles.statsGrid}>
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.title} className={styles.statCard}>
              <div className={styles.statTop}>
                <div>
                  <p className={styles.statTitle}>
                    {item.title}
                  </p>

                  <h2>{item.value}</h2>
                </div>

                <div
                  className={`${styles.statIcon} ${styles[item.color]}`}
                >
                  <Icon size={23} />
                </div>
              </div>

              <div className={styles.statBottom}>
                <span>
                  <TrendingUp size={14} />
                  Live count
                </span>
                <small>From PostgreSQL</small>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className={styles.chartGrid}>

        {/* Employee Growth Chart */}
        <Card className={styles.chartCard}>
          <div className={styles.cardHeading}>
            <div>
              <h3>Monthly New Hires</h3>
              <p>Employees joining each month</p>
            </div>

            <ArrowUpRight size={20} />
          </div>

          <div className={styles.chart}>
            {growthData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthData}>
                  <defs>
                    <linearGradient
                      id="employeeColor"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#6254e7"
                        stopOpacity={0.3}
                      />

                      <stop
                        offset="95%"
                        stopColor="#6254e7"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />

                  <Area
                    type="monotone"
                    dataKey="employees"
                    stroke="#6254e7"
                    strokeWidth={3}
                    fill="url(#employeeColor)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className={styles.emptyMessage}>
                No monthly joining data available.
              </p>
            )}
          </div>
        </Card>

        {/* Department Chart */}
        <Card className={styles.chartCard}>
          <div className={styles.cardHeading}>
            <div>
              <h3>Departments</h3>
              <p>Actual employee distribution</p>
            </div>
          </div>

          <div className={styles.pieChart}>
            {departmentData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={departmentData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {departmentData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className={styles.emptyMessage}>
                No department data available.
              </p>
            )}
          </div>

          <div className={styles.legend}>
            {departmentPercentages.map((item, index) => (
              <div key={item.name}>
                <span>
                  <i
                    style={{
                      background: COLORS[index % COLORS.length],
                    }}
                  />
                  {item.name}
                </span>

                <strong>{item.percentage}%</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Employees */}
      <Card className={styles.employeeCard}>
        <div className={styles.cardHeading}>
          <div>
            <h3>Recent Employees</h3>
            <p>Latest employee records from database</p>
          </div>

          <Link to="/employees" className={styles.viewButton}>
            View All
          </Link>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.employeeTable}>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {employees.length > 0 ? (
                employees.map((employee) => (
                  <tr key={employee.employee_code}>
                    <td>
                      <strong>{employee.name}</strong>
                      <small>{employee.email}</small>
                    </td>

                    <td>{employee.department}</td>

                    <td>
                      <span
                        className={
                          employee.status === "Active"
                            ? styles.activeStatus
                            : styles.inactiveStatus
                        }
                      >
                        {employee.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className={styles.emptyTable}>
                    No employees found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

    </div>
  );
}

export default Dashboard;
