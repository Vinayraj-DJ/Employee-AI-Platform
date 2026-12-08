
import { useState } from "react";
import Papa from "papaparse";
import Plot from "react-plotly.js";
import styles from "./DataAnalytics.module.css";
import ReactMarkdown from "react-markdown";

function DataAnalytics() {
  const [file, setFile] = useState(null);
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [error, setError] = useState("");

  // AI Insights states
  const [insights, setInsights] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  // Read CSV file
  const handleFileUpload = (event) => {
    const selectedFile = event.target.files[0];

    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setError("Please upload a CSV file.");
      return;
    }

    setFile(selectedFile);
    setData([]);
    setColumns([]);
    setError("");
    setInsights("");
    setAiError("");

    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,

      complete: (result) => {
        if (!result.data.length || !result.meta.fields?.length) {
          setError("CSV file is empty or has invalid headers.");
          return;
        }

        setData(result.data);
        setColumns(result.meta.fields);
      },

      error: () => {
        setError("Unable to read CSV file.");
      },
    });
  };

  // Identify numeric columns
  const numericColumns = columns.filter((column) => {
    const values = data
      .map((row) => row[column])
      .filter(
        (value) =>
          value !== null &&
          value !== undefined &&
          String(value).trim() !== ""
      );

    return (
      values.length > 0 &&
      values.every((value) => Number.isFinite(Number(value)))
    );
  });

  // Identify categorical columns
  const excludedColumnNames = [
    "id",
    "code",
    "email",
    "name",
    "phone",
  ];

  const categoricalColumns = columns.filter((column) => {
    const columnName = column.toLowerCase();

    if (
      excludedColumnNames.some((word) => columnName.includes(word))
    ) {
      return false;
    }

    const values = data
      .map((row) => String(row[column] ?? "").trim())
      .filter(Boolean);

    const uniqueValues = [...new Set(values)];

    return (
      uniqueValues.length > 1 &&
      uniqueValues.length <= 20
    );
  });

  // Count missing cells
  const missingValues = data.reduce((total, row) => {
    return (
      total +
      columns.filter(
        (column) =>
          row[column] === null ||
          row[column] === undefined ||
          String(row[column]).trim() === ""
      ).length
    );
  }, 0);

  // Generate category chart data
  const getCategoryChart = (column) => {
    const counts = {};

    data.forEach((row) => {
      const value = String(row[column] || "Unknown").trim();
      counts[value] = (counts[value] || 0) + 1;
    });

    return {
      x: Object.keys(counts),
      y: Object.values(counts),
      type: "bar",
      marker: { color: "#6366f1" },
    };
  };

  // Generate numeric chart data
  const getNumericChart = (column) => {
    const values = data
      .map((row) => Number(row[column]))
      .filter(Number.isFinite);

    return {
      x: values,
      type: "histogram",
      marker: { color: "#0d9488" },
    };
  };

  // Generate 3D chart when 3 numeric columns exist
  const get3DChart = () => {
    const [xColumn, yColumn, zColumn] = numericColumns;

    const validRows = data.filter((row) =>
      [xColumn, yColumn, zColumn].every(
        (column) =>
          row[column] !== "" &&
          row[column] !== null &&
          Number.isFinite(Number(row[column]))
      )
    );

    return {
      x: validRows.map((row) => Number(row[xColumn])),
      y: validRows.map((row) => Number(row[yColumn])),
      z: validRows.map((row) => Number(row[zColumn])),
      mode: "markers",
      type: "scatter3d",
      marker: {
        size: 6,
        color: validRows.map((row) => Number(row[zColumn])),
        colorscale: "Viridis",
      },
    };
  };

  // Generate AI Data Insights using Groq API
  const generateAIInsights = async () => {
    try {
      setAiLoading(true);
      setAiError("");
      setInsights("");

      // Prepare category analysis
      const categoryAnalysis = {};

      categoricalColumns.forEach((column) => {
        const counts = {};

        data.forEach((row) => {
          const value = String(row[column] || "Unknown").trim();
          counts[value] = (counts[value] || 0) + 1;
        });

        categoryAnalysis[column] = counts;
      });

      // Prepare numeric analysis
      const numericAnalysis = {};

      numericColumns.forEach((column) => {
        const values = data
          .map((row) => Number(row[column]))
          .filter(Number.isFinite);

        if (values.length > 0) {
          const total = values.reduce(
            (sum, value) => sum + value,
            0
          );

          numericAnalysis[column] = {
            average: Number((total / values.length).toFixed(2)),
            minimum: Math.min(...values),
            maximum: Math.max(...values),
          };
        }
      });

      // Send summary data to backend
      const summary = {
        totalRecords: data.length,
        totalColumns: columns.length,
        missingValues,
        categoryAnalysis,
        numericAnalysis,
      };

      const response = await fetch(
        "https://employee-ai-platform.onrender.com/api/ai/insights",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ summary }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "AI analysis failed."
        );
      }

      setInsights(result.insights);
    } catch (error) {
      console.error("AI Insights Error:", error);

      setAiError(
        error.message ||
          "Unable to generate AI insights. Please try again."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const chartLayout = {
    autosize: true,
    height: 350,
    margin: { l: 45, r: 20, t: 35, b: 55 },
    paper_bgcolor: "#ffffff",
    plot_bgcolor: "#ffffff",
    font: { family: "Arial", color: "#334155" },
  };

  return (
    <div className={styles.page}>
      <h2>AI Data Analytics</h2>

      <p>
        Upload CSV and generate analytical dashboards automatically.
      </p>

      {/* CSV Upload */}
      <div className={styles.uploadCard}>
        <h3>Upload CSV File</h3>

        <input
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileUpload}
        />

        {file && <p>Selected File: {file.name}</p>}

        {error && (
          <p className={styles.error}>{error}</p>
        )}
      </div>

      {data.length > 0 && (
        <>
          {/* KPI Cards */}
          <div className={styles.stats}>
            <div className={styles.card}>
              <h3>Total Records</h3>
              <h2>{data.length}</h2>
            </div>

            <div className={styles.card}>
              <h3>Total Columns</h3>
              <h2>{columns.length}</h2>
            </div>

            <div className={styles.card}>
              <h3>Numeric Columns</h3>
              <h2>{numericColumns.length}</h2>
            </div>

            <div className={styles.card}>
              <h3>Missing Values</h3>
              <h2>{missingValues}</h2>
            </div>
          </div>

          {/* Automatic Category Charts */}
          <div className={styles.chartSection}>
            <h3>Automatic Data Visualization</h3>

            <div className={styles.chartsGrid}>
              {categoricalColumns.map((column) => (
                <div className={styles.chartCard} key={column}>
                  <h4>{column} Analysis</h4>

                  <Plot
                    data={[getCategoryChart(column)]}
                    layout={{
                      ...chartLayout,
                      title: `${column} Distribution`,
                      xaxis: { title: column },
                      yaxis: {
                        title: "Number of Records",
                      },
                    }}
                    config={{
                      responsive: true,
                      displayModeBar: true,
                    }}
                    style={{ width: "100%" }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Numeric Charts */}
          {numericColumns.length > 0 && (
            <div className={styles.chartSection}>
              <h3>Numeric Data Analysis</h3>

              <div className={styles.chartsGrid}>
                {numericColumns.map((column) => (
                  <div className={styles.chartCard} key={column}>
                    <h4>{column} Distribution</h4>

                    <Plot
                      data={[getNumericChart(column)]}
                      layout={{
                        ...chartLayout,
                        title: `${column} Distribution`,
                        xaxis: { title: column },
                        yaxis: { title: "Frequency" },
                      }}
                      config={{ responsive: true }}
                      style={{ width: "100%" }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3D Visualization */}
          <div className={styles.chartSection}>
            <h3>3D Data Visualization</h3>

            {numericColumns.length >= 3 ? (
              <div className={styles.chartCard}>
                <p>
                  3D visualization using {numericColumns[0]},
                  {" "}{numericColumns[1]} and {numericColumns[2]}.
                </p>

                <Plot
                  data={[get3DChart()]}
                  layout={{
                    ...chartLayout,
                    height: 500,
                    title: "Interactive 3D Data Visualization",
                    scene: {
                      xaxis: { title: numericColumns[0] },
                      yaxis: { title: numericColumns[1] },
                      zaxis: { title: numericColumns[2] },
                    },
                  }}
                  config={{ responsive: true }}
                  style={{ width: "100%" }}
                />
              </div>
            ) : (
              <div className={styles.chartMessage}>
                At least 3 numeric columns are required for a
                3D graph. Upload a CSV containing 3 or more
                numeric columns.
              </div>
            )}
          </div>

          {/* AI Data Insights */}
          <div className={styles.chartSection}>
            <h3>AI Data Insights</h3>

            <div className={styles.aiCard}>
              <p>
                Generate intelligent insights and recommendations
                from your uploaded CSV data using Groq AI.
              </p>

              <button
                className={styles.aiButton}
                onClick={generateAIInsights}
                disabled={aiLoading}
              >
                {aiLoading
                  ? "Analyzing Data..."
                  : "Generate AI Insights"}
              </button>

              {aiError && (
                <p className={styles.error}>{aiError}</p>
              )}

              {insights && (
  <div className={styles.insightsResult}>
    <div className={styles.insightsHeader}>
      <span className={styles.aiIcon}>✦</span>
      <div>
        <h4>AI Analysis Results</h4>
        <p>Insights generated from your uploaded CSV data</p>
      </div>
    </div>

    <div className={styles.markdownContent}>
      <ReactMarkdown
        components={{
          h1: ({ children }) => <h2>{children}</h2>,
          h2: ({ children }) => <h3>{children}</h3>,
          h3: ({ children }) => <h4>{children}</h4>,
          strong: ({ children }) => <strong>{children}</strong>,
          ul: ({ children }) => <ul>{children}</ul>,
          ol: ({ children }) => <ol>{children}</ol>,
          li: ({ children }) => <li>{children}</li>,
          p: ({ children }) => <p>{children}</p>,
        }}
      >
        {insights}
      </ReactMarkdown>
    </div>
  </div>
)}
            </div>
          </div>

          {/* CSV Preview */}
          <div className={styles.preview}>
            <h3>CSV Data Preview</h3>

            <div className={styles.tableWrapper}>
              <table>
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {data.slice(0, 5).map((row, index) => (
                    <tr key={index}>
                      {columns.map((column) => (
                        <td key={column}>{row[column]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default DataAnalytics;
