
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import MainLayout from "./components/layout/MainLayout";

import Login from "./pages/Login/Login";
import Dashboard from "./pages/Dashboard/Dashboard";
import EmployeeDashboard from "./pages/EmployeeDashboard/EmployeeDashboard";
import EmployeeRegistration from "./pages/EmployeeRegistration/EmployeeRegistration";
import ChangePassword from "./pages/ChangePassword/ChangePassword";

import EmployeeUpload from "./components/EmployeeUpload/EmployeeUpload";
import Employees from "./pages/Employees/Employees";
import DynamicForm from "./pages/DynamicForm/DynamicForm";
import DataAnalytics from "./pages/DataAnalytics/DataAnalytics";
import BulkOperations from "./pages/BulkOperations/BulkOperations";
import AIChat from "./pages/AiChat/AiChat";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          {/* Public Login */}
          <Route path="/login" element={<Login />} />

          {/* Admin Only Routes */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/employee-upload" element={<EmployeeUpload />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/forms" element={<DynamicForm />} />
              <Route path="/ai-chat" element={<AIChat />} />
              <Route path="/bulk" element={<BulkOperations />} />
              <Route path="/data-analytics" element={<DataAnalytics />} />

              {/* Employee Registration */}
              <Route
                path="/register-employee"
                element={<EmployeeRegistration />}
              />
            </Route>
          </Route>

          {/* Employee Only Routes */}
          <Route element={<ProtectedRoute allowedRoles={["employee"]} />}>
            <Route
              path="/change-password"
              element={<ChangePassword />}
            />

            <Route
              path="/employee-dashboard"
              element={<EmployeeDashboard />}
            />
          </Route>

          {/* Unknown URL */}
          <Route path="*" element={<Navigate to="/login" replace />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
