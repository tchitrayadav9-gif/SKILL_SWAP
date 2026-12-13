import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentLayout from "./StudentLayout";
import { catalogApi, getErrorMessage, noteApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function UploadNotePage() {
  const { showError, showSuccess } = useAuth();
  const navigate = useNavigate();
  const [skills, setSkills] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skillId, setSkillId] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    catalogApi.getSkills()
      .then((res) => {
        const list = res.data.data.skills || [];
        setSkills(list);
        if (list.length) setSkillId(String(list[0].skill_id));
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) {
      showError("Please choose a PDF file (max 5 MB).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError("File size must be 5 MB or smaller.");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("skillId", skillId);
    formData.append("file", file);

    setUploading(true);
    try {
      await noteApi.upload(formData);
      showSuccess("PDF note uploaded!");
      navigate("/notes");
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  return (
    <StudentLayout>
      <h1 className="section-title">Upload PDF Study Notes</h1>
      <p className="section-subtitle">PDF files only, maximum 5 MB.</p>

      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: "600px" }}>
        <div className="form-group">
          <label htmlFor="note-title">Note Title</label>
          <input
            id="note-title"
            className="input"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. React Hooks Quick Reference"
          />
        </div>

        <div className="form-group">
          <label htmlFor="note-skill">Related Skill</label>
          <select
            id="note-skill"
            className="select"
            required
            value={skillId}
            onChange={(e) => setSkillId(e.target.value)}
          >
            {skills.map((s) => (
              <option key={s.skill_id} value={s.skill_id}>{s.skill_name} ({s.category_name})</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="note-desc">Description</label>
          <textarea
            id="note-desc"
            rows={3}
            className="textarea"
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize what topics are covered in this PDF..."
          />
        </div>

        <div className="form-group">
          <label htmlFor="note-file">PDF File (max 5 MB)</label>
          <input
            id="note-file"
            type="file"
            accept="application/pdf,.pdf"
            className="input"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={uploading}>
          {uploading ? "Uploading..." : "Upload PDF"}
        </button>
      </form>
    </StudentLayout>
  );
}
