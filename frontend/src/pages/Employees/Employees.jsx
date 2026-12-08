
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Employees.module.css";
import { useAuth } from "../../context/AuthContext";

import {
  getCachedEmployees,
  setCachedEmployees,
  clearEmployeeCache,
} from "../../utils/employeeCache";

function Employees() {
  const navigate = useNavigate();

  // Get JWT token from AuthContext
  const { token } = useAuth();

  const [employees, setEmployees] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [name, setName] = useState("");
  const [debouncedName, setDebouncedName] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [joiningDate, setJoiningDate] = useState("");

  const [sortBy, setSortBy] = useState("id");
  const [order, setOrder] = useState("DESC");

  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Store employee currently being edited
  const [editingEmployee, setEditingEmployee] = useState(null);

  // Store edit form values
  const [editForm, setEditForm] = useState({
    employee_code: "",
    name: "",
    email: "",
    department: "",
    designation: "",
    joining_date: "",
    status: "Active",
  });

  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Debouncing - wait 500ms after typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedName(name);
    }, 500);

    return () => clearTimeout(timer);
  }, [name]);

  // Fetch employees with JWT authentication
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        setLoading(true);
        setError("");

        if (!token) {
          throw new Error("Please login first.");
        }

        const params = new URLSearchParams({
          page,
          limit: pageSize,
          name: debouncedName,
          department,
          status,
          joining_date: joiningDate,
          sortBy,
          order,
        });

        const cacheKey = params.toString();
        const cachedData = getCachedEmployees(cacheKey);

        if (cachedData) {
          setEmployees(cachedData.employees);
          setPagination(cachedData.pagination);
          setLoading(false);
          return;
        }

        const response = await fetch(
          `https://employee-ai-platform.onrender.com/api/employees?${params}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch employees");
        }

        setCachedEmployees(cacheKey, data);
        setEmployees(data.employees || []);
        setPagination(data.pagination || {});
      } catch (err) {
        console.error("Fetch employees error:", err);
        setError(err.message || "Unable to load employees");
      } finally {
        setLoading(false);
      }
    };

    fetchEmployees();
  }, [
    token,
    page,
    pageSize,
    debouncedName,
    department,
    status,
    joiningDate,
    sortBy,
    order,
    refreshKey,
  ]);

  // DELETE EMPLOYEE
  const handleDelete = async (employeeId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this employee?"
    );

    if (!confirmDelete) return;

    try {
      if (!token) {
        throw new Error("Please login first.");
      }

      const response = await fetch(
        `https://employee-ai-platform.onrender.com/api/employees/${employeeId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete employee");
      }

      clearEmployeeCache();

      alert("Employee deleted successfully!");

      setEmployees((previousEmployees) =>
        previousEmployees.filter(
          (employee) => employee.id !== employeeId
        )
      );

      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      alert(err.message);
    }
  };

  // Navigate to Dynamic Form with employee ID
  const handleEdit = (employee) => {
    navigate(`/forms?edit=${employee.id}`);
  };

  // Update edit form values
  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Update employee details with JWT authentication
  const handleUpdate = async (e) => {
    e.preventDefault();

    if (
      !editForm.employee_code.trim() ||
      !editForm.name.trim() ||
      !editForm.email.trim() ||
      !editForm.department.trim()
    ) {
      alert("Please fill all required fields.");
      return;
    }

    try {
      setSaving(true);

      if (!token) {
        throw new Error("Please login first.");
      }

      const response = await fetch(
        `https://employee-ai-platform.onrender.com/api/employees/${editingEmployee.id}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(editForm),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update employee");
      }

      clearEmployeeCache();

      setEditingEmployee(null);

      setRefreshKey((previous) => previous + 1);

      alert("Employee updated successfully!");
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Clear filters
  const clearFilters = () => {
    setName("");
    setDepartment("");
    setStatus("");
    setJoiningDate("");
    setSortBy("id");
    setOrder("DESC");
    setPage(1);
  };

  return (
    <div className={styles.page}>
      <h2>Employees</h2>
      <p>Manage, filter and sort employee records.</p>

      <div className={styles.filters}>
        <input
          type="text"
          placeholder="Search employee name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setPage(1);
          }}
        />

        <select
          value={department}
          onChange={(e) => {
            setDepartment(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Departments</option>
          <option value="Development">Development</option>
          <option value="HR">HR</option>
          <option value="Marketing">Marketing</option>
          <option value="Finance">Finance</option>
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="On Leave">On Leave</option>
        </select>

        <input
          type="date"
          value={joiningDate}
          onChange={(e) => {
            setJoiningDate(e.target.value);
            setPage(1);
          }}
        />

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
        >
          <option value="id">Default</option>
          <option value="name">Name</option>
          <option value="joining_date">Joining Date</option>
          <option value="department">Department</option>
          <option value="status">Status</option>
        </select>

        <select
          value={order}
          onChange={(e) => {
            setOrder(e.target.value);
            setPage(1);
          }}
        >
          <option value="ASC">Ascending</option>
          <option value="DESC">Descending</option>
        </select>

        <button onClick={clearFilters}>Clear Filters</button>
      </div>

      {loading && <p>Loading employees...</p>}

      {error && <p className={styles.error}>{error}</p>}

      {!loading && !error && (
        <>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Employee ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Joining Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {employees.length > 0 ? (
                  employees.map((employee) => (
                    <tr key={employee.id}>
                      <td>{employee.employee_code}</td>
                      <td>{employee.name}</td>
                      <td>{employee.email}</td>
                      <td>{employee.department}</td>
                      <td>{employee.designation || "-"}</td>

                      <td>
                        {employee.joining_date
                          ? String(employee.joining_date).slice(0, 10)
                          : "-"}
                      </td>

                      <td>{employee.status}</td>

                      <td className={styles.actionButtons}>
                        <button
                          className={styles.editButton}
                          onClick={() => handleEdit(employee)}
                        >
                          Edit
                        </button>

                        <button
                          className={styles.deleteButton}
                          onClick={() => handleDelete(employee.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8">No employees found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className={styles.pagination}>
            <label>
              Records per page:{" "}
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="20">20</option>
              </select>
            </label>

            <span>
              Page {pagination.currentPage || 1} of{" "}
              {pagination.totalPages || 0}
            </span>

            <button
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <button
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}

      {/* Employee update form */}
      {editingEmployee && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Edit Employee</h3>
            <p>Update employee information below.</p>

            <form onSubmit={handleUpdate}>
              <label>
                Employee Code
                <input
                  name="employee_code"
                  value={editForm.employee_code}
                  onChange={handleEditChange}
                  required
                />
              </label>

              <label>
                Name
                <input
                  name="name"
                  value={editForm.name}
                  onChange={handleEditChange}
                  required
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={editForm.email}
                  onChange={handleEditChange}
                  required
                />
              </label>

              <label>
                Department
                <select
                  name="department"
                  value={editForm.department}
                  onChange={handleEditChange}
                  required
                >
                  <option value="Development">Development</option>
                  <option value="HR">HR</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Finance">Finance</option>
                </select>
              </label>

              <label>
                Designation
                <input
                  name="designation"
                  value={editForm.designation}
                  onChange={handleEditChange}
                />
              </label>

              <label>
                Joining Date
                <input
                  type="date"
                  name="joining_date"
                  value={editForm.joining_date}
                  onChange={handleEditChange}
                />
              </label>

              <label>
                Status
                <select
                  name="status"
                  value={editForm.status}
                  onChange={handleEditChange}
                  required
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </label>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => setEditingEmployee(null)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.saveButton}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Employees;
