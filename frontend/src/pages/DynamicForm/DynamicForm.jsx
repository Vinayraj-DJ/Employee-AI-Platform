
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import styles from "./DynamicForm.module.css";
import { clearEmployeeCache } from "../../utils/employeeCache";
import { useAuth } from "../../context/AuthContext";

function DynamicForm() {
  const { token } = useAuth();

  const [formConfig, setFormConfig] = useState(null);
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // Read employee ID from URL
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const editId = searchParams.get("edit");
  const isEditMode = Boolean(editId);

  // Load dynamic form and employee details
  useEffect(() => {
    const fetchFormAndEmployee = async () => {
      try {
        setLoading(true);
        setMessage("");

        if (!token) {
          throw new Error("Please login first.");
        }

        // JWT Authentication Headers
        const authHeaders = {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        };

        // Get dynamic form configuration
        const formResponse = await fetch(
          "https://employee-ai-platform.onrender.com/api/forms/employee",
          {
            headers: authHeaders,
          }
        );

        const formResult = await formResponse.json();

        if (!formResponse.ok) {
          throw new Error(formResult.message || "Unable to load form");
        }

        setFormConfig(formResult.form);

        // If edit mode, fetch existing employee
        if (editId) {
          const employeeResponse = await fetch(
            `https://employee-ai-platform.onrender.com/api/employees/${editId}`,
            {
              headers: authHeaders,
            }
          );

          const employeeResult = await employeeResponse.json();

          if (!employeeResponse.ok) {
            throw new Error(
              employeeResult.message || "Unable to load employee"
            );
          }

          const employee = employeeResult.employee;

          // Populate existing employee details
          setFormData({
            employee_code: employee.employee_code || "",
            name: employee.name || "",
            email: employee.email || "",
            department: employee.department || "",
            designation: employee.designation || "",
            joining_date: employee.joining_date
              ? String(employee.joining_date).slice(0, 10)
              : "",
            status: employee.status || "Active",
          });
        } else {
          setFormData({});
        }
      } catch (error) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFormAndEmployee();
  }, [editId, token]);

  // Handle input changes
  const handleChange = (name, value) => {
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    formConfig.fields.forEach((field) => {
      const value = String(formData[field.name] || "").trim();
      const rules = field.validation || {};

      if (field.required && !value) {
        newErrors[field.name] = `${field.label} is required`;
        return;
      }

      if (!value) return;

      if (rules.minLength && value.length < rules.minLength) {
        newErrors[field.name] =
          `Minimum ${rules.minLength} characters required`;
      }

      if (rules.maxLength && value.length > rules.maxLength) {
        newErrors[field.name] =
          `Maximum ${rules.maxLength} characters allowed`;
      }

      if (
        rules.pattern === "email" &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ) {
        newErrors[field.name] = "Enter a valid email address";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Create or update employee
  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (!validateForm()) return;

    try {
      setSaving(true);

      if (!token) {
        throw new Error("Please login first.");
      }

      const url = isEditMode
        ? `https://employee-ai-platform.onrender.com/api/employees/${editId}`
        : "https://employee-ai-platform.onrender.com/api/employees";

      const response = await fetch(url, {
        method: isEditMode ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          (isEditMode
            ? "Failed to update employee"
            : "Failed to create employee")
        );
      }

      // Clear old employee cache after successful save
      clearEmployeeCache();

      setMessage(
        isEditMode
          ? "Employee updated successfully!"
          : "Employee created successfully!"
      );

      if (!isEditMode) {
        setFormData({});
        setErrors({});
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading dynamic form...</p>;
  }

  if (!formConfig) {
    return (
      <p className={styles.error}>
        {message || "Form unavailable"}
      </p>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.formCard}>
        <h2>
          {isEditMode ? "Update Employee" : formConfig.formTitle}
        </h2>

        <p>
          {isEditMode
            ? "Update the existing employee details."
            : "Create a new employee using the dynamic form."}
        </p>

        <form onSubmit={handleSubmit}>
          <div className={styles.fields}>
            {formConfig.fields.map((field) => (
              <div className={styles.field} key={field.name}>
                <label htmlFor={field.name}>
                  {field.label}
                  {field.required && <span> *</span>}
                </label>

                {field.type === "select" ? (
                  <select
                    id={field.name}
                    value={formData[field.name] || ""}
                    onChange={(event) =>
                      handleChange(field.name, event.target.value)
                    }
                  >
                    <option value="">
                      Select {field.label}
                    </option>

                    {field.options?.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={field.name}
                    type={field.type}
                    placeholder={field.placeholder || ""}
                    value={formData[field.name] || ""}
                    onChange={(event) =>
                      handleChange(field.name, event.target.value)
                    }
                  />
                )}

                {errors[field.name] && (
                  <small className={styles.error}>
                    {errors[field.name]}
                  </small>
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : isEditMode
                ? "Update Employee"
                : "Create Employee"}
          </button>

          {isEditMode && (
            <button
              type="button"
              onClick={() => navigate("/employees")}
              style={{ marginLeft: "10px" }}
            >
              Cancel
            </button>
          )}
        </form>

        {message && (
          <p
            className={
              message.includes("successfully")
                ? styles.success
                : styles.error
            }
          >
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

export default DynamicForm;
