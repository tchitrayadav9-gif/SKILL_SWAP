import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Award, BookOpen, Download, Eye, FileText, Globe, X } from "lucide-react";
import StudentLayout from "./StudentLayout";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { getErrorMessage, resourceApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function LearningResourcesPage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [allResources, setAllResources] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [subject, setSubject] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [preview, setPreview] = useState(null);
  const [previewLoadingId, setPreviewLoadingId] = useState("");

  const loadResources = useCallback(async () => {
    setLoading(true);
    try {
      const res = await resourceApi.list({ limit: 100 });
      setAllResources(res.data.data.resources || []);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  useEffect(() => {
    return () => {
      if (preview?.url) {
        window.URL.revokeObjectURL(preview.url);
      }
    };
  }, [preview]);

  const categories = useMemo(
    () => [...new Set(allResources.map((r) => r.category))].sort(),
    [allResources]
  );

  const subjects = useMemo(() => {
    const base = category
      ? allResources.filter((r) => r.category === category)
      : allResources;
    return [...new Set(base.map((r) => r.subject))].sort();
  }, [allResources, category]);

  const filteredResources = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allResources.filter((r) => {
      if (category && r.category !== category) return false;
      if (subject && r.subject !== subject) return false;
      if (difficulty && r.difficultyLevel !== difficulty) return false;
      if (!term) return true;
      return (
        r.subject.toLowerCase().includes(term) ||
        r.title.toLowerCase().includes(term) ||
        r.category.toLowerCase().includes(term) ||
        r.description.toLowerCase().includes(term)
      );
    });
  }, [allResources, search, category, subject, difficulty]);

  async function handlePreview(resource) {
    setPreviewLoadingId(resource.id);
    try {
      const res = await resourceApi.preview(resource.id);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      setPreview((old) => {
        if (old?.url) window.URL.revokeObjectURL(old.url);
        return { title: resource.title, subject: resource.subject, url, resource };
      });
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setPreviewLoadingId("");
    }
  }

  async function handleDownload(resource) {
    try {
      const res = await resourceApi.download(resource.id);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = resource.originalName || `${resource.subject}_Course.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showSuccess(`Downloaded ${resource.subject} course PDF.`);
      loadResources();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  function closePreview() {
    if (preview?.url) {
      window.URL.revokeObjectURL(preview.url);
    }
    setPreview(null);
  }

  return (
    <StudentLayout>
      <div style={{ marginBottom: "1.25rem" }}>
        <h1 className="section-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.2rem" }}>
          <BookOpen size={25} color="#4F46E5" /> Official Learning Resources
        </h1>
        <p style={{ margin: 0, color: "var(--muted)" }}>
          Built-in 25-page English course PDFs published by SkillSwap Admin ({filteredResources.length} courses shown).
        </p>
      </div>

      {/* Search & Filters */}
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="grid grid-4" style={{ gap: "0.75rem" }}>
          <input
            className="input"
            placeholder="Search subject, title, or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search learning resources"
          />
          <select
            className="select"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setSubject(""); }}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            className="select"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-label="Filter by subject"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            className="select"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            aria-label="Filter by difficulty"
          >
            <option value="">All Difficulty Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState text="Loading official learning resources..." />
      ) : !filteredResources.length ? (
        <EmptyState
          title="No learning resources match your filters"
          description="Try clearing your search or selecting another category."
        />
      ) : (
        <div className="grid grid-3">
          {filteredResources.map((r) => (
            <article
              key={r.id}
              className="card card-hover"
              style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.85rem" }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.55rem" }}>
                  <span className="badge badge-indigo">
                    <Award size={13} /> Official Resource
                  </span>
                  <span className={`badge ${r.difficultyLevel === "Beginner" ? "badge-green" : r.difficultyLevel === "Intermediate" ? "badge-amber" : "badge-red"}`}>
                    {r.difficultyLevel}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.25rem" }}>
                  <FileText size={20} color="#DC2626" style={{ flexShrink: 0 }} />
                  <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{r.subject}</h2>
                </div>

                <div style={{ fontSize: "0.83rem", fontWeight: 700, color: "var(--secondary-dark)", marginBottom: "0.45rem" }}>
                  {r.category} · {r.title}
                </div>

                <p style={{ margin: "0 0 0.75rem", fontSize: "0.88rem", color: "var(--muted)" }}>
                  {r.description}
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.8rem", color: "var(--muted)" }}>
                  <span>{r.pageCount} pages</span>
                  <span>•</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
                    <Globe size={12} /> {r.language}
                  </span>
                  <span>•</span>
                  <span>{r.downloadCount} downloads</span>
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--primary)", fontWeight: 600, marginTop: "0.35rem" }}>
                  Published by SkillSwap Admin
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={previewLoadingId === r.id}
                  onClick={() => handlePreview(r)}
                >
                  <Eye size={15} /> {previewLoadingId === r.id ? "Opening..." : "View PDF"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleDownload(r)}
                >
                  <Download size={15} /> Download PDF
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* In-Website PDF Preview Modal */}
      {preview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${preview.title}`}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.72)",
            zIndex: 200,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem"
          }}
        >
          <div
            className="card"
            style={{
              width: "min(980px, 100%)",
              height: "88vh",
              display: "flex",
              flexDirection: "column",
              padding: "1rem"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
              <div>
                <strong style={{ fontSize: "1.05rem" }}>{preview.subject}: {preview.title}</strong>
                <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
                  Official SkillSwap Learning Material · 25 pages · English
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleDownload(preview.resource)}
                >
                  <Download size={15} /> Download
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={closePreview} aria-label="Close preview">
                  <X size={16} /> Close
                </button>
              </div>
            </div>
            <iframe
              title={preview.title}
              src={preview.url}
              style={{ flex: 1, width: "100%", border: "1px solid var(--border)", borderRadius: "10px" }}
            />
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
