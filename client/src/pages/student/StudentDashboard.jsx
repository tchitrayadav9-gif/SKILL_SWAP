import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  Target
} from "lucide-react";
import StudentLayout from "./StudentLayout";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { getErrorMessage, noteApi, resourceApi, studentApi, swapApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function StudentDashboard() {
  const { showError } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [matches, setMatches] = useState([]);
  const [swaps, setSwaps] = useState([]);
  const [notes, setNotes] = useState([]);
  const [resources, setResources] = useState([]);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const [profileRes, matchesRes, swapsRes, notesRes, resourcesRes] = await Promise.all([
          studentApi.getMyProfile(),
          studentApi.getMatches({ limit: 4 }),
          swapApi.list(),
          noteApi.list({ limit: 4 }),
          resourceApi.list({ limit: 4 })
        ]);
        setProfile(profileRes.data.data.user);
        setMatches(matchesRes.data.data.matches || []);
        setSwaps(swapsRes.data.data.swaps || []);
        setNotes(notesRes.data.data.notes || []);
        setResources(resourcesRes.data.data.resources || []);
      } catch (error) {
        showError(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, [showError]);

  if (loading) {
    return (
      <StudentLayout>
        <LoadingState text="Loading your SkillSwap dashboard..." />
      </StudentLayout>
    );
  }

  const pendingCount = swaps.filter((s) => s.status === "pending").length;
  const completedCount = swaps.filter((s) => s.status === "completed").length;
  const upcomingSessions = swaps.filter((s) => s.status === "accepted").slice(0, 4);

  return (
    <StudentLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: "0.2rem" }}>
            Welcome, {profile?.name}
          </h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>
            {profile?.collegeName} · {profile?.department} ({profile?.academicYear})
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
          <Link to="/profile" className="btn btn-outline">Edit Skills</Link>
          <Link to="/roadmap" className="btn btn-primary">
            <Bot size={17} /> Generate AI Roadmap
          </Link>
        </div>
      </div>

      {/* Summary Cards (Section 27) */}
      <div className="grid grid-4" style={{ marginBottom: "1.5rem" }}>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Skills I Know</div>
            <div className="stat-value">{profile?.skillsKnown?.length || 0}</div>
          </div>
          <BookOpen size={28} color="#4F46E5" />
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Skills to Learn</div>
            <div className="stat-value" style={{ color: "var(--secondary-dark)" }}>
              {profile?.skillsWanted?.length || 0}
            </div>
          </div>
          <Target size={28} color="#14B8A6" />
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Pending Requests</div>
            <div className="stat-value" style={{ color: "var(--accent)" }}>{pendingCount}</div>
          </div>
          <Clock size={28} color="#F59E0B" />
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Completed Exchanges</div>
            <div className="stat-value" style={{ color: "var(--success)" }}>{completedCount}</div>
          </div>
          <CheckCircle2 size={28} color="#16A34A" />
        </div>
      </div>

      <div className="grid grid-2">
        {/* Recommended Learning Partners */}
        <section className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Sparkles size={18} color="#4F46E5" /> Recommended Partners
            </h2>
            <Link to="/matches" style={{ color: "var(--primary)", fontWeight: 600, fontSize: "0.88rem" }}>View all</Link>
          </div>

          {!matches.length ? (
            <EmptyState
              title="No matches yet"
              description="Add skills you know and want to learn in your profile."
              action={<Link to="/profile" className="btn btn-primary btn-sm">Update Profile</Link>}
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {matches.map((m) => (
                <div key={m.id} style={{ padding: "0.85rem", border: "1px solid var(--border)", borderRadius: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                    <strong>{m.name}</strong>
                    <span className={`badge ${m.isMutual ? "badge-green" : "badge-indigo"}`}>
                      {m.matchPercentage}% {m.isMutual ? "Mutual" : "Match"}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--muted)", margin: "0.25rem 0 0.5rem" }}>
                    Teaches: {m.matchingSkills?.theyCanTeachMe?.map((s) => s.skill_name).join(", ") || "—"}
                  </div>
                  <Link to={`/students/${m.id}`} className="btn btn-outline btn-sm">View Profile</Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Learning Sessions */}
        <section className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Calendar size={18} color="#14B8A6" /> Upcoming Learning Sessions
            </h2>
            <Link to="/sessions" style={{ color: "var(--primary)", fontWeight: 600, fontSize: "0.88rem" }}>Manage</Link>
          </div>

          {!upcomingSessions.length ? (
            <EmptyState
              title="No upcoming sessions"
              description="Accepted swap requests appear here with Google Meet details."
              action={<Link to="/swaps" className="btn btn-outline btn-sm">Check Swap Requests</Link>}
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {upcomingSessions.map((s) => (
                <div key={s.id} style={{ padding: "0.85rem", border: "1px solid var(--border)", borderRadius: "10px" }}>
                  <div style={{ fontWeight: 700 }}>
                    {s.offeredSkill} ↔ {s.wantedSkill}
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--muted)", margin: "0.25rem 0" }}>
                    {s.sessionDate ? new Date(s.sessionDate).toLocaleDateString() : "Date TBD"}{" "}
                    {s.sessionTime && `at ${s.sessionTime}`} ({s.sessionDuration} min)
                  </div>
                  {s.meetLink ? (
                    <a href={s.meetLink} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      Join Google Meet
                    </a>
                  ) : (
                    <Link to="/sessions" className="btn btn-outline btn-sm">Add Meet Link</Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recently Shared Notes */}
        <section className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <FileText size={18} color="#F59E0B" /> Recently Shared Notes
            </h2>
            <Link to="/notes" style={{ color: "var(--primary)", fontWeight: 600, fontSize: "0.88rem" }}>Open Library</Link>
          </div>

          {!notes.length ? (
            <EmptyState
              title="No notes shared yet"
              description="Upload helpful PDF study guides for fellow students."
              action={<Link to="/notes/upload" className="btn btn-primary btn-sm">Upload PDF</Link>}
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
              {notes.map((n) => (
                <div key={n.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.7rem", border: "1px solid var(--border)", borderRadius: "10px" }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{n.title}</div>
                    <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
                      {n.skillName} · {n.downloadCount} downloads
                    </div>
                  </div>
                  <Link to="/notes" className="btn btn-outline btn-sm">View</Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Activities & Quick AI Roadmap Access */}
        <section className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Official Course Library</h2>
            <Link to="/resources" style={{ color: "var(--primary)", fontWeight: 600, fontSize: "0.88rem" }}>Browse all 17 PDFs</Link>
          </div>
          {resources.map((resItem) => (
            <div key={resItem.id} style={{ padding: "0.55rem 0", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <div>
                <strong style={{ fontSize: "0.92rem" }}>{resItem.subject}</strong>
                <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                  {resItem.category} · {resItem.difficultyLevel} · {resItem.pageCount} pages
                </div>
              </div>
              <Link to="/resources" className="btn btn-outline btn-sm">Open</Link>
            </div>
          ))}
          <div style={{ marginTop: "1rem", padding: "1rem", borderRadius: "12px", background: "linear-gradient(135deg, #EEF2FF, #CCFBF1)" }}>
            <strong>Not sure what to learn next?</strong>
            <p style={{ margin: "0.35rem 0 0.75rem", fontSize: "0.88rem", color: "var(--text)" }}>
              Tell Gemini your career goal and get an ordered SkillSwap learning plan.
            </p>
            <Link to="/roadmap" className="btn btn-primary btn-sm">Open AI Roadmap</Link>
          </div>
        </section>
      </div>
    </StudentLayout>
  );
}
