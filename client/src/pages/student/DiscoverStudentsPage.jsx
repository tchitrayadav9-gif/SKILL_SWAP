import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StudentLayout from "./StudentLayout";
import StarRating from "../../components/StarRating";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { catalogApi, getErrorMessage, studentApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function DiscoverStudentsPage() {
  const { showError } = useAuth();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    categoryId: "",
    skillId: "",
    department: "",
    academicYear: "",
    sort: "rating",
    page: 1
  });
  const [meta, setMeta] = useState({ total: 0, pages: 1 });

  useEffect(() => {
    Promise.all([catalogApi.getCategories(), catalogApi.getSkills()])
      .then(([catRes, skillRes]) => {
        setCategories(catRes.data.data.categories || []);
        setSkills(skillRes.data.data.skills || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function loadStudents() {
      setLoading(true);
      try {
        const params = { ...filters, limit: 9 };
        Object.keys(params).forEach((k) => {
          if (params[k] === "") delete params[k];
        });
        const res = await studentApi.listStudents(params);
        setStudents(res.data.data.students || []);
        setMeta({
          total: res.data.data.total || 0,
          pages: res.data.data.pages || 1
        });
      } catch (error) {
        showError(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    }
    loadStudents();
  }, [filters, showError]);

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  }

  return (
    <StudentLayout>
      <h1 className="section-title">Discover Students</h1>
      <p className="section-subtitle">
        Search by name, skill, department, academic year, or rating ({meta.total} students).
      </p>

      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="grid grid-3" style={{ gap: "0.75rem" }}>
          <input
            className="input"
            placeholder="Search name or skill..."
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            aria-label="Search students"
          />
          <select
            className="select"
            value={filters.categoryId}
            onChange={(e) => updateFilter("categoryId", e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.skillId}
            onChange={(e) => updateFilter("skillId", e.target.value)}
            aria-label="Filter by known skill"
          >
            <option value="">Any Known Skill</option>
            {skills.map((s) => (
              <option key={s.skill_id} value={s.skill_id}>{s.skill_name}</option>
            ))}
          </select>
          <input
            className="input"
            placeholder="Department (e.g. CSE)"
            value={filters.department}
            onChange={(e) => updateFilter("department", e.target.value)}
            aria-label="Filter by department"
          />
          <select
            className="select"
            value={filters.academicYear}
            onChange={(e) => updateFilter("academicYear", e.target.value)}
            aria-label="Filter by year"
          >
            <option value="">All Academic Years</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </select>
          <select
            className="select"
            value={filters.sort}
            onChange={(e) => updateFilter("sort", e.target.value)}
            aria-label="Sort students"
          >
            <option value="rating">Sort: Highest Rating</option>
            <option value="recent">Sort: Recently Joined</option>
            <option value="name">Sort: Alphabetical</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState text="Searching students..." />
      ) : !students.length ? (
        <EmptyState title="No students found" description="Try clearing some search filters." />
      ) : (
        <>
          <div className="grid grid-3">
            {students.map((student) => (
              <div key={student.id} className="card card-hover" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.75rem" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                    <div>
                      <strong style={{ fontSize: "1.08rem" }}>{student.name}</strong>
                      <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                        {student.department} · {student.academicYear}
                      </div>
                    </div>
                    {student.matchPercentage > 0 && (
                      <span className={`badge ${student.isMutual ? "badge-green" : "badge-indigo"}`}>
                        {student.matchPercentage}% Match
                      </span>
                    )}
                  </div>

                  <div style={{ margin: "0.5rem 0" }}>
                    <StarRating rating={student.rating?.average} count={student.rating?.count} />
                  </div>

                  <div style={{ fontSize: "0.84rem", marginBottom: "0.4rem" }}>
                    <strong>Knows:</strong>{" "}
                    {student.skillsKnown?.map((s) => s.skill_name).join(", ") || "None listed"}
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                    <strong>Wants:</strong>{" "}
                    {student.skillsWanted?.map((s) => s.skill_name).join(", ") || "None listed"}
                  </div>
                </div>

                <Link to={`/students/${student.id}`} className="btn btn-primary btn-sm">
                  View Profile &amp; Swap
                </Link>
              </div>
            ))}
          </div>

          {meta.pages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "1.5rem", alignItems: "center" }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={filters.page <= 1}
                onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
              >
                Previous
              </button>
              <span style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
                Page {filters.page} of {meta.pages}
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={filters.page >= meta.pages}
                onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </StudentLayout>
  );
}
