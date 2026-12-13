import React, { useState } from "react";
import AdminLayout from "./AdminLayout";
import { adminApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function CsvImportPage() {
  const { showError, showSuccess } = useAuth();
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) {
      showError("Please choose a .csv file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setImporting(true);
    try {
      const res = await adminApi.importSkillsCsv(formData);
      setSummary(res.data.data);
      showSuccess(`CSV processed: ${res.data.data.imported} imported, ${res.data.data.skipped} skipped.`);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setImporting(false);
    }
  }

  return (
    <AdminLayout>
      <h1 className="section-title">CSV Skill Import</h1>
      <p className="section-subtitle">
        Stream-parses a CSV file via Node.js Transform streams and inserts skills in a SQLite transaction.
      </p>

      <div className="card" style={{ maxWidth: "620px" }}>
        <p style={{ marginTop: 0, fontSize: "0.9rem", color: "var(--muted)" }}>
          Required CSV header: <code>category_name,skill_name,description,difficulty_level</code>
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="csv-file">Choose CSV File (max 2 MB)</label>
            <input
              id="csv-file"
              type="file"
              accept=".csv,text/csv"
              className="input"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={importing}>
            {importing ? "Importing..." : "Upload & Import CSV"}
          </button>
        </form>

        {summary && (
          <div style={{ marginTop: "1.25rem", padding: "1rem", borderRadius: "10px", background: "#F8FAFC", border: "1px solid var(--border)" }}>
            <strong>Import Summary</strong>
            <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.25rem" }}>
              <li>Bytes processed: {summary.bytesProcessed}</li>
              <li>Rows read: {summary.rowsRead}</li>
              <li>Skills imported: {summary.imported}</li>
              <li>Duplicates skipped: {summary.skipped}</li>
              <li>Invalid rows: {summary.invalid}</li>
            </ul>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
