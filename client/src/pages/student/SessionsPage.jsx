import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink, Video } from "lucide-react";
import StudentLayout from "./StudentLayout";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { getErrorMessage, swapApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function SessionsPage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState([]);
  const [editing, setEditing] = useState(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await swapApi.list({ status: "accepted" });
      setSessions(res.data.data.swaps || []);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  async function handleSaveSession(event) {
    event.preventDefault();
    try {
      await swapApi.updateSession(editing.id, {
        sessionDate: editing.sessionDate || undefined,
        sessionTime: editing.sessionTime,
        sessionDuration: Number(editing.sessionDuration),
        meetLink: editing.meetLink
      });
      showSuccess("Session & Google Meet link saved!");
      setEditing(null);
      loadSessions();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  async function handleConfirmComplete(id) {
    try {
      const res = await swapApi.complete(id);
      showSuccess(res.data.message);
      loadSessions();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  return (
    <StudentLayout>
      <div className="toolbar" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: "0.2rem" }}>Online Learning Sessions</h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>
            Schedule dates, add Google Meet links, join meetings, and confirm completion.
          </p>
        </div>
        <a
          href="https://meet.google.com/"
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary"
        >
          <Video size={17} /> Create Google Meet <ExternalLink size={15} />
        </a>
      </div>

      {loading ? (
        <LoadingState text="Loading upcoming sessions..." />
      ) : !sessions.length ? (
        <EmptyState
          title="No active learning sessions"
          description="Once you accept a swap request, schedule your Google Meet session here."
        />
      ) : (
        <div className="grid grid-2">
          {sessions.map((s) => (
            <div key={s.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{s.fromUser?.name} ↔ {s.toUser?.name}</strong>
                <span className="badge badge-teal">{s.sessionDuration} min</span>
              </div>
              <div style={{ margin: "0.4rem 0", fontSize: "0.94rem" }}>
                {s.offeredSkill} ↔ {s.wantedSkill}
              </div>
              <div style={{ fontSize: "0.86rem", color: "var(--muted)", marginBottom: "0.75rem" }}>
                Date: {s.sessionDate ? new Date(s.sessionDate).toLocaleDateString() : "Not set"}{" "}
                {s.sessionTime && `· Time: ${s.sessionTime}`}
              </div>

              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.5rem" }}>
                {s.meetLink && (
                  <a href={s.meetLink} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                    Join Session
                  </a>
                )}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setEditing({
                    id: s.id,
                    sessionDate: s.sessionDate ? s.sessionDate.slice(0, 10) : "",
                    sessionTime: s.sessionTime || "",
                    sessionDuration: s.sessionDuration || 60,
                    meetLink: s.meetLink || ""
                  })}
                >
                  Edit Schedule / Meet Link
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleConfirmComplete(s.id)}>
                  Confirm Completed
                </button>
              </div>

              {editing?.id === s.id && (
                <form onSubmit={handleSaveSession} style={{ marginTop: "0.85rem", paddingTop: "0.85rem", borderTop: "1px solid var(--border)" }}>
                  <div className="grid grid-3" style={{ gap: "0.5rem" }}>
                    <div className="form-group">
                      <label htmlFor={`date-${s.id}`}>Date</label>
                      <input
                        id={`date-${s.id}`}
                        type="date"
                        className="input"
                        value={editing.sessionDate}
                        onChange={(e) => setEditing({ ...editing, sessionDate: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor={`time-${s.id}`}>Time</label>
                      <input
                        id={`time-${s.id}`}
                        type="time"
                        className="input"
                        value={editing.sessionTime}
                        onChange={(e) => setEditing({ ...editing, sessionTime: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor={`dur-${s.id}`}>Duration</label>
                      <input
                        id={`dur-${s.id}`}
                        type="number"
                        min={15}
                        max={240}
                        className="input"
                        value={editing.sessionDuration}
                        onChange={(e) => setEditing({ ...editing, sessionDuration: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor={`meet-${s.id}`}>Google Meet URL</label>
                    <input
                      id={`meet-${s.id}`}
                      type="url"
                      className="input"
                      placeholder="https://meet.google.com/abc-defg-hij"
                      value={editing.meetLink}
                      onChange={(e) => setEditing({ ...editing, meetLink: e.target.value })}
                    />
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="submit" className="btn btn-primary btn-sm">Save</button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </StudentLayout>
  );
}
