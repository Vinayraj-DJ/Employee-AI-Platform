
import { useState } from "react";
import styles from "./EmployeeUpload.module.css";
import { useAuth } from "../../context/AuthContext";

function EmployeeUpload() {
  const { token } = useAuth();

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    setMessage("");
    setResult(null);

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const allowedExtensions = [".csv", ".xlsx", ".xls"];
    const extension = selectedFile.name
      .slice(selectedFile.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setMessage("Please select a CSV or Excel file.");
      setFile(null);
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setMessage("File size must be less than 10 MB.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select a file first.");
      return;
    }

    if (!token) {
      setMessage("Please login first.");
      return;
    }

    setLoading(true);
    setMessage("");
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(
        "https://employee-ai-platform.onrender.com/api/employees/upload",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Upload failed");
      }

      setResult(data);
      setMessage(data.message);
      setFile(null);

      // Reset the file input
      document.getElementById("employee-file").value = "";
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h2>Bulk Employee Upload</h2>

        <p className={styles.description}>
          Upload employee details using Excel or CSV files.
        </p>

        <label className={styles.fileLabel} htmlFor="employee-file">
          Select Excel / CSV File
        </label>

        <input
          id="employee-file"
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileChange}
          className={styles.fileInput}
        />

        {file && (
          <p className={styles.fileName}>
            Selected: {file.name}
          </p>
        )}

        <button
          className={styles.uploadButton}
          onClick={handleUpload}
          disabled={!file || loading}
        >
          {loading ? "Uploading..." : "Upload Employees"}
        </button>

        {message && (
          <p className={styles.message}>{message}</p>
        )}

        {result && (
          <div className={styles.result}>
            <h3>Upload Summary</h3>

            <p>Total Records: {result.totalReceived}</p>
            <p>Inserted: {result.insertedCount}</p>
            <p>Duplicates: {result.duplicateCount}</p>
            <p>Invalid: {result.invalidCount}</p>

            {result.errors?.length > 0 && (
              <div>
                <h4>Validation Errors</h4>

                {result.errors.map((error, index) => (
                  <p key={index}>
                    Row {error.row}: {error.message}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default EmployeeUpload;
