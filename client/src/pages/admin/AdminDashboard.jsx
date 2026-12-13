import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, FileText, Repeat, Star, Users } from "lucide-react";
import AdminLayout from "./AdminLayout";
import { LoadingState } from "../../components/StateBoxes";
import { adminApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function AdminDashboard() {
  const { showError } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    adminApi.getStats()
      .then((res) => setStats(res.data.data))
      .catch((error) => showError(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [showError]);

  if (loading) {
    return (
      <AdminLayout>
        <LoadingState text="Loading platform statistics..." />
      </AdminLayout>
    );
  }

  const totalSwaps = stats?.totalSwaps || 0;

  return (
    <AdminLayout>
      <h1 className="section-title">Admin Overview</h1>
      <p className="section-subtitle">
        Live platform metrics computed via the native MongoDB driver and SQLite.
      </p>

      <div className="grid grid-3" style={{ marginBottom: "1.5rem" }}>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Students</div>
            <div className="stat-value">{stats?.totalStudents ?? 0}</div>
          </div>
          <Users size={28} color="#4F46E5" />
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Active Students</div>
            <div className="stat-value" style={{ color: "var(--success)" }}>{stats?.activeStudents ?? 0}</div>
          </div>
          <Users size={28} color="#16A34A" />
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Skills</div>
            <div className="stat-value" style={{ color: "var(--secondary-dark)" }}>{stats?.totalSkills ?? 0}</div>
          </div>
          <BookOpen size={28} color="#14B8A6" />
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Exchanges</div>
            <div className="stat-value">{totalSwaps}</div>
          </div>
          <Repeat size={28} color="#4F46E5" />
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Completed Exchanges</div>
            <div className="stat-value" style={{ color: "var(--success)" }}>{stats?.completedExchanges ?? 0}</div>
          </div>
          <CheckCircle2 size={28} color="#16A34A" />
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Total PDF Notes</div>
            <div className="stat-value" style={{ color: "var(--accent)" }}>{stats?.totalNotes ?? 0}</div>
          </div>
          <FileText size={28} color="#F59E0B" />
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>Swap Status Breakdown</h2>
          {(stats?.swapsByStatus || []).map((row) => {
            const pct = totalSwaps ? Math.round((row.count / totalSwaps) * 100) : 0;
            return (
              <div key={row._id} style={{ marginBottom: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", marginBottom: "0.25rem" }}>
                  <strong style={{ textTransform: "capitalize" }}>{row._id}</strong>
                  <span>{row.count} ({pct}%)</span>
                </div>
                <div style={{ height: "8px", background: "#E2E8F0", borderRadius: "999px", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg, #4F46E5, #14B8A6)" }} />
                </div>
              </div>
            );
          })}
          {!stats?.swapsByStatus?.length && (
            <p style={{ color: "var(--muted)", margin: 0 }}>No swap requests recorded yet.</p>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Star size={18} color="#F59E0B" /> Platform Quality &amp; Quick Actions
          </h2>
          <p style={{ color: "var(--muted)" }}>
            Average review rating across completed swaps:{" "}
            <strong>{stats?.averageRating || 0} / 5</strong> ({stats?.totalReviews || 0} reviews)
          </p>
          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
            <Link to="/admin/users" className="btn btn-primary btn-sm">Manage Students</Link>
            <Link to="/admin/skills" className="btn btn-secondary btn-sm">Manage Skills</Link>
            <Link to="/admin/csv-import" className="btn btn-outline btn-sm">Import CSV</Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
