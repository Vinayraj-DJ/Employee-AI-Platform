
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  // Check login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check user role
  if (!allowedRoles.includes(user?.role)) {
    return <Navigate to="/login" replace />;
  }

  // Force employee to change temporary password
  if (
    user?.role === "employee" &&
    user?.must_change_password === true &&
    location.pathname !== "/change-password"
  ) {
    return <Navigate to="/change-password" replace />;
  }

  // Prevent employee from reopening Change Password
  if (
    user?.role === "employee" &&
    user?.must_change_password === false &&
    location.pathname === "/change-password"
  ) {
    return <Navigate to="/employee-dashboard" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
