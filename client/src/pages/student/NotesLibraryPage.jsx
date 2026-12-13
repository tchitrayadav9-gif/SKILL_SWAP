import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Trash2, Upload } from "lucide-react";
import StudentLayout from "./StudentLayout";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { catalogApi, getErrorMessage, noteApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function NotesLibraryPage() {
  const { user, showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState([]);
  const [skills, setSkills] = useState([]);
  const [search, setSearch] = useState("");
  const [skillId, setSkillId] = useState("");
  const [sort, setSort] = useState("recent");

  useEffect(() => {
    catalogApi.getSkills().then((res) => setSkills(res.data.data.skills || [])).catch(() => {});
  }, []);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort };
      if (search.trim()) params.search = search.trim();
      if (skillId) params.skillId = skillId;
      const res = await noteApi.list(params);
      setNotes(res.data.data.notes || []);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [search, skillId, sort, showError]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  async function handleDownload(note) {
    try {
      const res = await noteApi.download(note.id);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = note.originalName || `${note.title}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      loadNotes();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  async function handleDelete(noteId) {
    if (!window.confirm("Delete this PDF note permanently?")) return;
    try {
      await noteApi.remove(noteId);
      showSuccess("Note deleted.");
      loadNotes();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  return (
    <StudentLayout>
      <div className="toolbar" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: "0.2rem" }}>Study Notes Library</h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>Browse and download peer-shared PDF study notes.</p>
        </div>
        <Link to="/notes/upload" className="btn btn-primary">
          <Upload size={17} /> Upload PDF Note
        </Link>
      </div>

      <div className="card toolbar">
        <input
          className="input"
          style={{ flex: "1 1 220px" }}
          placeholder="Search notes by title or skill..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="select" style={{ maxWidth: "220px" }} value={skillId} onChange={(e) => setSkillId(e.target.value)}>
          <option value="">All Skills</option>
          {skills.map((s) => (
            <option key={s.skill_id} value={s.skill_id}>{s.skill_name}</option>
          ))}
        </select>
        <select className="select" style={{ maxWidth: "200px" }} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recent">Sort: Newest</option>
          <option value="downloads">Sort: Most Downloaded</option>
          <option value="title">Sort: Title A-Z</option>
        </select>
      </div>

      {loading ? (
        <LoadingState text="Loading notes..." />
      ) : !notes.length ? (
        <EmptyState
          title="No PDF notes match your filters"
          description="Be the first to upload a study guide for this skill!"
          action={<Link to="/notes/upload" className="btn btn-primary btn-sm">Upload Note</Link>}
        />
      ) : (
        <div className="grid grid-3">
          {notes.map((n) => {
            const isOwner = (n.uploadedBy?._id || n.uploadedBy?.id) === user.id;
            return (
              <div key={n.id} className="card card-hover" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.75rem" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                    <strong>{n.title}</strong>
                    <span className="badge badge-indigo">{n.skillName}</span>
                  </div>
                  <p style={{ fontSize: "0.86rem", color: "var(--muted)", margin: "0.45rem 0" }}>
                    {n.description || "Study material shared on SkillSwap."}
                  </p>
                  <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                    By {n.uploadedBy?.name || "Student"} · {(n.fileSize / 1024).toFixed(0)} KB · {n.downloadCount} downloads
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDownload(n)}>
                    <Download size={15} /> Download PDF
                  </button>
                  {isOwner && (
                    <button type="button" className="btn btn-outline btn-sm" style={{ color: "var(--error)" }} onClick={() => handleDelete(n.id)}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </StudentLayout>
  );
}
