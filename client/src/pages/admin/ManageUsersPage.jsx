import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "./AdminLayout";
import { LoadingState } from "../../components/StateBoxes";
import { adminApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function ManageUsersPage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (search.trim()) params.search = search.trim();
      if (activeFilter !== "") params.active = activeFilter;
      const res = await adminApi.listUsers(params);
      setUsers(res.data.data.users || []);
      setPages(res.data.data.pages || 1);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page, search, activeFilter, showError]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleToggleActive(user) {
    const nextState = !user.isActive;
    const actionLabel = nextState ? "activate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${user.name}?`)) return;
    try {
      await adminApi.updateUserStatus(user._id, { isActive: nextState });
      showSuccess(`${user.name} is now ${nextState ? "active" : "inactive"}.`);
      loadUsers();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  return (
    <AdminLayout>
      <h1 className="section-title">Manage Users</h1>
      <p className="section-subtitle">Search students and activate or deactivate accounts.</p>

      <div className="card toolbar">
        <input
          className="input"
          style={{ flex: "1 1 220px" }}
          placeholder="Search name, email, or department..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select
          className="select"
          style={{ maxWidth: "180px" }}
          value={activeFilter}
          onChange={(e) => { setActiveFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </div>

      {loading ? (
        <LoadingState text="Loading users..." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td>{u.department || "—"}</td>
                  <td><span className="badge badge-indigo">{u.role}</span></td>
                  <td>
                    <span className={`badge ${u.isActive ? "badge-green" : "badge-red"}`}>
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${u.isActive ? "btn-danger" : "btn-success"}`}
                      onClick={() => handleToggleActive(u)}
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", marginTop: "1rem" }}>
          <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span>Page {page} of {pages}</span>
          <button type="button" className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      )}
    </AdminLayout>
  );
}
