import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "./AdminLayout";
import { LoadingState } from "../../components/StateBoxes";
import { adminApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function ManageSwapsPage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [swaps, setSwaps] = useState([]);
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listSwaps(status ? { status } : {});
      setSwaps(res.data.data.swaps || []);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [status, showError]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleReject(swapId) {
    if (!window.confirm("Moderate and reject this swap request?")) return;
    try {
      await adminApi.moderateSwap(swapId, { status: "rejected" });
      showSuccess("Swap request moderated.");
      load();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  return (
    <AdminLayout>
      <div className="toolbar" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: "0.2rem" }}>Monitor Swap Requests</h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>Review and moderate student swap activity.</p>
        </div>
        <select className="select" style={{ maxWidth: "200px" }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <LoadingState text="Loading swap requests..." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>From</th>
                <th>To</th>
                <th>Skills</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {swaps.map((s) => (
                <tr key={s._id}>
                  <td>{s.fromUser?.name || "—"}</td>
                  <td>{s.toUser?.name || "—"}</td>
                  <td>{s.offeredSkillName} ↔ {s.wantedSkillName}</td>
                  <td><span className="badge badge-indigo">{s.status}</span></td>
                  <td>
                    {["pending", "accepted"].includes(s.status) ? (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleReject(s._id)}>
                        Reject
                      </button>
                    ) : (
                      <span style={{ color: "var(--muted)" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
