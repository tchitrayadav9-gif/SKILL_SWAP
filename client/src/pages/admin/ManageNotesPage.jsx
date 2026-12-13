import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "./AdminLayout";
import { LoadingState } from "../../components/StateBoxes";
import { adminApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function ManageNotesPage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listNotes();
      setNotes(res.data.data.notes || []);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleRemove(note) {
    if (!window.confirm(`Remove note "${note.title}"?`)) return;
    try {
      await adminApi.removeNote(note.id);
      showSuccess("Note removed.");
      load();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  return (
    <AdminLayout>
      <h1 className="section-title">Notes Management</h1>
      <p className="section-subtitle">Monitor uploaded study PDFs and remove inappropriate files.</p>

      {loading ? (
        <LoadingState text="Loading uploaded notes..." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Skill</th>
                <th>Uploaded By</th>
                <th>Size</th>
                <th>Downloads</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {notes.map((n) => (
                <tr key={n.id}>
                  <td><strong>{n.title}</strong></td>
                  <td>{n.skillName}</td>
                  <td>{n.uploadedBy?.name || "—"}</td>
                  <td>{(n.fileSize / 1024).toFixed(0)} KB</td>
                  <td>{n.downloadCount}</td>
                  <td>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRemove(n)}>
                      Remove
                    </button>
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
