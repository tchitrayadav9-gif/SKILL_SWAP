import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  BookMarked,
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  PlayCircle,
  ScrollText,
  X
} from "lucide-react";
import StudentLayout from "./StudentLayout";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { getErrorMessage, resourceApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const RESOURCE_FORMATS = [
  "All",
  "Course PDF",
  "YouTube Video",
  "Research Paper",
  "Textbook",
  "GATE & Govt Exam"
];

function getYouTubeEmbedUrl(rawUrl) {
  if (!rawUrl) return "";
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "").trim();
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      const list = u.searchParams.get("list");
      if (list) return `https://www.youtube.com/embed/videoseries?list=${list}`;
    }
    return "";
  } catch {
    return "";
  }
}

function getFormatIcon(format) {
  switch (format) {
    case "YouTube Video":
      return <PlayCircle size={20} color="#DC2626" style={{ flexShrink: 0 }} />;
    case "Research Paper":
      return <ScrollText size={20} color="#4F46E5" style={{ flexShrink: 0 }} />;
    case "Textbook":
      return <BookMarked size={20} color="#0D9488" style={{ flexShrink: 0 }} />;
    case "GATE & Govt Exam":
      return <GraduationCap size={20} color="#D97706" style={{ flexShrink: 0 }} />;
    default:
      return <FileText size={20} color="#DC2626" style={{ flexShrink: 0 }} />;
  }
}

function getFormatBadgeClass(format) {
  switch (format) {
    case "YouTube Video":
      return "badge-red";
    case "Research Paper":
      return "badge-indigo";
    case "Textbook":
      return "badge-teal";
    case "GATE & Govt Exam":
      return "badge-amber";
    default:
      return "badge-indigo";
  }
}

export default function LearningResourcesPage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [allResources, setAllResources] = useState([]);
  const [search, setSearch] = useState("");
  const [resourceFormat, setResourceFormat] = useState("All");
  const [category, setCategory] = useState("");
  const [subject, setSubject] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [preview, setPreview] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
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
      const fmt = r.resourceFormat || "Course PDF";
      if (resourceFormat !== "All" && fmt !== resourceFormat) return false;
      if (category && r.category !== category) return false;
      if (subject && r.subject !== subject) return false;
      if (difficulty && r.difficultyLevel !== difficulty) return false;
      if (!term) return true;
      return (
        r.subject.toLowerCase().includes(term) ||
        r.title.toLowerCase().includes(term) ||
        r.category.toLowerCase().includes(term) ||
        r.description.toLowerCase().includes(term) ||
        fmt.toLowerCase().includes(term) ||
        (r.examOrSource || "").toLowerCase().includes(term)
      );
    });
  }, [allResources, search, resourceFormat, category, subject, difficulty]);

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
          <BookOpen size={25} color="#4F46E5" /> Learning Resources Library
        </h1>
        <p style={{ margin: 0, color: "var(--muted)" }}>
          Course PDFs, YouTube video lectures, research papers, open textbooks, and GATE &amp; Govt Exam guides ({filteredResources.length} resources shown).
        </p>
      </div>

      {/* Format Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        {RESOURCE_FORMATS.map((fmt) => {
          const active = resourceFormat === fmt;
          const count = fmt === "All"
            ? allResources.length
            : allResources.filter((r) => (r.resourceFormat || "Course PDF") === fmt).length;
          return (
            <button
              key={fmt}
              type="button"
              onClick={() => setResourceFormat(fmt)}
              className={`btn btn-sm ${active ? "btn-primary" : "btn-outline"}`}
            >
              {fmt} ({count})
            </button>
          );
        })}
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
          {filteredResources.map((r) => {
            const fmt = r.resourceFormat || "Course PDF";
            const embedUrl = getYouTubeEmbedUrl(r.externalUrl);
            const hasPdf = r.hasPdf !== false && Boolean(r.originalName);
            return (
              <article
                key={r.id}
                className="card card-hover"
                style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.85rem" }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.55rem" }}>
                    <span className={`badge ${getFormatBadgeClass(fmt)}`}>
                      <Award size={13} /> {fmt}
                    </span>
                    <span className={`badge ${r.difficultyLevel === "Beginner" ? "badge-green" : r.difficultyLevel === "Intermediate" ? "badge-amber" : "badge-red"}`}>
                      {r.difficultyLevel}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.25rem" }}>
                    {getFormatIcon(fmt)}
                    <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{r.subject}</h2>
                  </div>

                  <div style={{ fontSize: "0.83rem", fontWeight: 700, color: "var(--secondary-dark)", marginBottom: "0.45rem" }}>
                    {r.category} · {r.title}
                  </div>

                  <p style={{ margin: "0 0 0.75rem", fontSize: "0.88rem", color: "var(--muted)" }}>
                    {r.description}
                  </p>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.8rem", color: "var(--muted)" }}>
                    {r.pageCount > 0 && (
                      <>
                        <span>{r.pageCount} pages</span>
                        <span>•</span>
                      </>
                    )}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
                      <Globe size={12} /> {r.language || "English"}
                    </span>
                    {hasPdf && (
                      <>
                        <span>•</span>
                        <span>{r.downloadCount} downloads</span>
                      </>
                    )}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--primary)", fontWeight: 600, marginTop: "0.35rem" }}>
                    {r.examOrSource ? r.examOrSource : "Published by SkillSwap Admin"}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {hasPdf && (
                    <>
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
                    </>
                  )}
                  {embedUrl && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setVideoPreview({ title: r.title, subject: r.subject, embedUrl, externalUrl: r.externalUrl })}
                    >
                      <PlayCircle size={15} /> Watch Video
                    </button>
                  )}
                  {r.externalUrl && (
                    <a
                      href={r.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`btn btn-sm ${hasPdf || embedUrl ? "btn-outline" : "btn-primary"}`}
                    >
                      <ExternalLink size={15} />{" "}
                      {fmt === "YouTube Video"
                        ? "YouTube"
                        : fmt === "Research Paper"
                          ? "Open Paper"
                          : fmt === "Textbook"
                            ? "Read Textbook"
                            : "Open Exam Resource"}
                    </a>
                  )}
                </div>
              </article>
            );
          })}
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

      {/* Embedded YouTube Player Modal */}
      {videoPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Watch ${videoPreview.title}`}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.78)",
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
              width: "min(960px, 100%)",
              height: "82vh",
              display: "flex",
              flexDirection: "column",
              padding: "1rem"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
              <div>
                <strong style={{ fontSize: "1.05rem" }}>{videoPreview.subject}: {videoPreview.title}</strong>
                <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>YouTube Video Lecture</div>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <a
                  href={videoPreview.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <ExternalLink size={15} /> Open in YouTube
                </a>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setVideoPreview(null)}
                  aria-label="Close video player"
                >
                  <X size={16} /> Close
                </button>
              </div>
            </div>
            <iframe
              title={videoPreview.title}
              src={videoPreview.embedUrl}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ flex: 1, width: "100%", border: "1px solid var(--border)", borderRadius: "10px" }}
            />
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
