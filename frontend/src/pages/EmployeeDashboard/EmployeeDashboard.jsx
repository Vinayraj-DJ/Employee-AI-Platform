
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import {
  UserRound,
  BriefcaseBusiness,
  CalendarDays,
  LogOut,
  Mail,
  Building2,
  BadgeCheck,
  CalendarCheck,
} from "lucide-react";

import styles from "./EmployeeDashboard.module.css";

function EmployeeDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch logged-in employee profile
  useEffect(() => {
    const fetchMyProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "https://employee-ai-platform.onrender.com/api/employees/me",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to fetch employee profile"
          );
        }

        setEmployee(data.employee);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchMyProfile();
    } else {
      setLoading(false);
      setError("Please login again.");
    }
  }, [token]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return <div className={styles.loading}>Loading your dashboard...</div>;
  }

  if (error) {
    return (
      <div className={styles.page}>
        <div className={styles.errorBox}>
          <h2>Unable to load your profile</h2>
          <p>{error}</p>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h2>Employee Portal</h2>
          <p>Employee Management System</p>
        </div>

        <button onClick={handleLogout} className={styles.logoutButton}>
          <LogOut size={18} />
          Logout
        </button>
      </header>

      <main className={styles.content}>
        <section className={styles.welcome}>
          <div>
            <h1>Welcome, {employee?.name || user?.name}!</h1>
            <p>Welcome to your personal employee dashboard.</p>
          </div>

          <div className={styles.welcomeIcon}>
            <UserRound size={40} />
          </div>
        </section>

        <section className={styles.cards}>
          <div className={styles.card}>
            <UserRound size={25} />
            <h3>My Profile</h3>
            <p>View your personal employee information.</p>
          </div>

          <div className={styles.card}>
            <BriefcaseBusiness size={25} />
            <h3>My Department</h3>
            <p>{employee?.department || "Not assigned"}</p>
          </div>

          <div className={styles.card}>
            <CalendarDays size={25} />
            <h3>Joining Date</h3>
            <p>
              {employee?.joining_date
                ? new Date(employee.joining_date).toLocaleDateString()
                : "Not available"}
            </p>
          </div>
        </section>

        <section className={styles.profile}>
          <h2>My Employee Information</h2>

          <p>
            <UserRound size={17} />
            <strong>Name:</strong> {employee?.name}
          </p>

          <p>
            <Mail size={17} />
            <strong>Email:</strong> {employee?.email}
          </p>

          <p>
            <BadgeCheck size={17} />
            <strong>Employee Code:</strong>{" "}
            {employee?.employee_code || "Not available"}
          </p>

          <p>
            <Building2 size={17} />
            <strong>Department:</strong>{" "}
            {employee?.department || "Not assigned"}
          </p>

          <p>
            <BriefcaseBusiness size={17} />
            <strong>Designation:</strong>{" "}
            {employee?.designation || "Not assigned"}
          </p>

          <p>
            <CalendarCheck size={17} />
            <strong>Joining Date:</strong>{" "}
            {employee?.joining_date
              ? new Date(employee.joining_date).toLocaleDateString()
              : "Not available"}
          </p>

          <p>
            <BadgeCheck size={17} />
            <strong>Status:</strong> {employee?.status || "Not available"}
          </p>
        </section>
      </main>
    </div>
  );
}

export default EmployeeDashboard;
