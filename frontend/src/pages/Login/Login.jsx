
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ShieldCheck, Users, LockKeyhole, Mail } from "lucide-react";
import styles from "./Login.module.css";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [selectedRole, setSelectedRole] = useState("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "https://employee-ai-platform.onrender.com/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed");
      }

      if (!["admin", "employee"].includes(data.user.role)) {
        throw new Error("Invalid user role.");
      }

      // Verify selected login type matches the actual account role
      if (data.user.role !== selectedRole) {
        throw new Error(
          `This account is not registered as ${selectedRole}. Please select the correct login type.`
        );
      }

      login({
        token: data.token,
        user: data.user,
      });

      if (data.user.role === "admin") {
        navigate("/", { replace: true });
      } else if (data.user.must_change_password === true) {
        navigate("/change-password", { replace: true });
      } else {
        navigate("/employee-dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Unable to login");
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = selectedRole === "admin";

  return (
    <div className={`${styles.loginPage} ${isAdmin ? styles.adminPage : styles.employeePage}`}>
      <div className={styles.loginCard}>

        <div className={styles.brand}>
          <div className={styles.logo}>E</div>
          <h1>EmployeeAI</h1>
          <p>Employee Management Platform</p>
        </div>

        <div className={styles.welcome}>
          <h2>Welcome Back!</h2>
          <p>Select your account type to continue</p>
        </div>

        <div className={styles.roleSelector}>
          <button
            type="button"
            className={`${styles.roleButton} ${isAdmin ? styles.activeAdmin : ""}`}
            onClick={() => {
              setSelectedRole("admin");
              setError("");
            }}
          >
            <ShieldCheck size={22} />
            <span>Admin Login</span>
          </button>

          <button
            type="button"
            className={`${styles.roleButton} ${!isAdmin ? styles.activeEmployee : ""}`}
            onClick={() => {
              setSelectedRole("employee");
              setError("");
            }}
          >
            <Users size={22} />
            <span>Employee Login</span>
          </button>
        </div>

        <div className={styles.loginHeading}>
          <h3>{isAdmin ? "Admin Portal" : "Employee Portal"}</h3>
          <p>
            {isAdmin
              ? "Sign in to manage your organization"
              : "Sign in to access your employee account"}
          </p>
        </div>

        <form onSubmit={handleLogin}>
          <div className={styles.formGroup}>
            <label>Email Address</label>
            <div className={styles.inputWrapper}>
              <Mail size={18} />
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label>Password</label>
            <div className={styles.inputWrapper}>
              <LockKeyhole size={18} />
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <div className={styles.error}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className={styles.submitButton}
            disabled={loading}
          >
            {loading
              ? "Signing in..."
              : `Sign In as ${isAdmin ? "Admin" : "Employee"}`}
          </button>
        </form>

        <p className={styles.footer}>
          Secure Login • EmployeeAI Platform
        </p>
      </div>
    </div>
  );
}

export default Login;
