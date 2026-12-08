
import { useState } from "react";
import styles from "./BulkOperations.module.css";
import { clearEmployeeCache } from "../../utils/employeeCache";
import { useAuth } from "../../context/AuthContext";

function BulkOperations() {
  const { token } = useAuth();

  const [operation, setOperation] = useState("insert");

  const [employeesJSON, setEmployeesJSON] = useState("");
  const [ids, setIds] = useState("");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [insertResult, setInsertResult] = useState(null);

  // BULK OPERATION HANDLER
  const handleSubmit = async () => {
    try {
      setLoading(true);
      setMessage("");
      setError("");
      setInsertResult(null);

      if (!token) {
        throw new Error("Please login first.");
      }

      let method = "";
      let body = {};

      // BULK INSERT
      if (operation === "insert") {
        const employees = JSON.parse(employeesJSON);

        if (!Array.isArray(employees) || employees.length === 0) {
          throw new Error("Enter a valid employee array.");
        }

        method = "POST";
        body = { employees };
      }

      // VALIDATE EMPLOYEE IDS
      if (operation === "update" || operation === "delete") {
        const enteredIds = ids.split(",").map((id) => id.trim());

        if (
          enteredIds.length === 0 ||
          enteredIds.some(
            (id) =>
              !/^[1-9]\d*$/.test(id) ||
              !Number.isSafeInteger(Number(id))
          )
        ) {
          throw new Error("Enter valid employee IDs separated by commas.");
        }

        const employeeIds = enteredIds.map(Number);

        if (operation === "update") {
          const updates = {};

          if (department.trim()) {
            updates.department = department.trim();
          }

          if (designation.trim()) {
            updates.designation = designation.trim();
          }

          if (status) {
            updates.status = status;
          }

          if (Object.keys(updates).length === 0) {
            throw new Error("Enter at least one field to update.");
          }

          method = "PATCH";
          body = {
            ids: employeeIds,
            updates,
          };
        }

        // BULK DELETE
        if (operation === "delete") {
          const confirmed = window.confirm(
            `Are you sure you want to delete ${employeeIds.length} employee(s)?`
          );

          if (!confirmed) {
            return;
          }

          method = "DELETE";
          body = { ids: employeeIds };
        }
      }

      // SEND REQUEST TO BACKEND WITH JWT TOKEN
      const response = await fetch(
        "https://employee-ai-platform.onrender.com/api/employees/bulk",
        {
          method,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Bulk operation failed.");
      }

      // CLEAR EMPLOYEE CACHE
      clearEmployeeCache();

      // INSERT RESULT SUMMARY
      if (operation === "insert") {
        const result = {
          total: body.employees.length,
          inserted: data.insertedCount ?? 0,
          duplicates: data.duplicateCount ?? 0,
          invalid: data.invalidCount ?? 0,
          errors: Array.isArray(data.errors) ? data.errors : [],
        };

        setInsertResult(result);

        setMessage("Bulk Insert completed successfully!");
        setEmployeesJSON("");
      }

      // UPDATE RESULT
      if (operation === "update") {
        setMessage(
          data.message || "Bulk Update completed successfully!"
        );

        setIds("");
        setDepartment("");
        setDesignation("");
        setStatus("");
      }

      // DELETE RESULT
      if (operation === "delete") {
        setMessage(
          data.message || "Bulk Delete completed successfully!"
        );

        setIds("");
      }
    } catch (err) {
      console.error("Bulk Operation Error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>Bulk Operations</h1>

      <p className={styles.description}>
        Insert, update and delete multiple employee records in one request.
      </p>

      {/* OPERATION SELECTION */}
      <div className={styles.operationButtons}>
        <button
          className={`${styles.operationButton} ${
            operation === "insert" ? styles.active : ""
          }`}
          onClick={() => {
            setOperation("insert");
            setMessage("");
            setError("");
            setInsertResult(null);
          }}
        >
          Bulk Insert
        </button>

        <button
          className={`${styles.operationButton} ${
            operation === "update" ? styles.active : ""
          }`}
          onClick={() => {
            setOperation("update");
            setMessage("");
            setError("");
            setInsertResult(null);
          }}
        >
          Bulk Update
        </button>

        <button
          className={`${styles.operationButton} ${
            operation === "delete" ? styles.active : ""
          }`}
          onClick={() => {
            setOperation("delete");
            setMessage("");
            setError("");
            setInsertResult(null);
          }}
        >
          Bulk Delete
        </button>
      </div>

      {/* BULK INSERT FORM */}
      {operation === "insert" && (
        <div className={styles.formContainer}>
          <h2>Bulk Insert Employees</h2>

          <label>Employee JSON Data</label>

          <textarea
            className={styles.textarea}
            value={employeesJSON}
            onChange={(e) => setEmployeesJSON(e.target.value)}
            onPaste={(e) => {
              const pastedText = e.clipboardData.getData("text");
              console.log("Pasted data:", pastedText);
            }}
            placeholder="Paste employee JSON array here..."
            rows={14}
            spellCheck={false}
          />

          <p className={styles.hint}>
            Enter an array of employee objects. Maximum 10,000 records.
          </p>
        </div>
      )}

      {/* BULK UPDATE FORM */}
      {operation === "update" && (
        <div className={styles.formContainer}>
          <h2>Bulk Update Employees</h2>

          <label>Employee IDs</label>

          <input
            className={styles.input}
            type="text"
            value={ids}
            onChange={(e) => setIds(e.target.value)}
            placeholder="Example: 29, 30, 31"
          />

          <label>Department</label>

          <input
            className={styles.input}
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Enter new department"
          />

          <label>Designation</label>

          <input
            className={styles.input}
            type="text"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Enter new designation"
          />

          <label>Status</label>

          <select
            className={styles.input}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Keep existing status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="On Leave">On Leave</option>
          </select>
        </div>
      )}

      {/* BULK DELETE FORM */}
      {operation === "delete" && (
        <div className={styles.formContainer}>
          <h2>Bulk Delete Employees</h2>

          <label>Employee IDs</label>

          <input
            className={styles.input}
            type="text"
            value={ids}
            onChange={(e) => setIds(e.target.value)}
            placeholder="Example: 29, 30, 31"
          />

          <p className={styles.warning}>
            Warning: Selected employee records will be permanently deleted.
          </p>
        </div>
      )}

      {/* SUBMIT BUTTON */}
      <button
        className={styles.submitButton}
        onClick={handleSubmit}
        disabled={loading}
      >
        {loading ? "Processing..." : "Submit"}
      </button>

      {/* SUCCESS MESSAGE */}
      {message && (
        <div className={styles.success}>
          {message}
        </div>
      )}

      {/* INSERT SUMMARY */}
      {insertResult && (
        <div className={styles.resultContainer}>
          <h3>Bulk Insert Summary</h3>

          <div className={styles.resultGrid}>
            <div className={styles.resultCard}>
              <span>Total Submitted</span>
              <strong>{insertResult.total}</strong>
            </div>

            <div className={styles.resultCard}>
              <span>Inserted</span>
              <strong>{insertResult.inserted}</strong>
            </div>

            <div className={styles.resultCard}>
              <span>Duplicates</span>
              <strong>{insertResult.duplicates}</strong>
            </div>

            <div className={styles.resultCard}>
              <span>Invalid</span>
              <strong>{insertResult.invalid}</strong>
            </div>
          </div>

          {insertResult.errors.length > 0 && (
            <div className={styles.errorDetails}>
              <h4>Validation Errors</h4>

              {insertResult.errors.map((item, index) => (
                <p key={index}>
                  {typeof item === "string"
                    ? item
                    : JSON.stringify(item)}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className={styles.error}>
          {error}
        </div>
      )}
    </div>
  );
}

export default BulkOperations;
