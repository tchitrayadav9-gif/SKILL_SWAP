import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StudentLayout from "./StudentLayout";
import StarRating from "../../components/StarRating";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { getErrorMessage, studentApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function MatchesPage() {
  const { showError } = useAuth();
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    studentApi.getMatches()
      .then((res) => setMatches(res.data.data.matches || []))
      .catch((error) => showError(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [showError]);

  return (
    <StudentLayout>
      <h1 className="section-title">Recommended Skill Matches</h1>
      <p className="section-subtitle">
        Mutual matches (where you teach each other) are prioritized automatically.
      </p>

      {loading ? (
        <LoadingState text="Finding your best matches..." />
      ) : !matches.length ? (
        <EmptyState
          title="No skill matches found yet"
          description="Select skills you know and skills you want to learn in your profile."
          action={<Link to="/profile" className="btn btn-primary">Update Skills</Link>}
        />
      ) : (
        <div className="grid grid-2">
          {matches.map((m) => (
            <div key={m.id} className="card card-hover">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
                <div>
                  <h3 style={{ margin: 0 }}>{m.name}</h3>
                  <div style={{ fontSize: "0.86rem", color: "var(--muted)" }}>
                    {m.collegeName} · {m.department} ({m.academicYear})
                  </div>
                </div>
                <span className={`badge ${m.isMutual ? "badge-green" : "badge-amber"}`}>
                  {m.matchPercentage}% · {m.isMutual ? "Mutual Match" : "One-Sided"}
                </span>
              </div>

              <div style={{ margin: "0.6rem 0" }}>
                <StarRating rating={m.rating?.average} count={m.rating?.count} />
                {m.availability && (
                  <span style={{ marginLeft: "0.75rem", fontSize: "0.84rem", color: "var(--muted)" }}>
                    Available: {m.availability}
                  </span>
                )}
              </div>

              <div style={{ fontSize: "0.88rem", marginBottom: "0.35rem" }}>
                <strong>Can teach you:</strong>{" "}
                {m.matchingSkills?.theyCanTeachMe?.map((s) => s.skill_name).join(", ") || "—"}
              </div>
              <div style={{ fontSize: "0.88rem", marginBottom: "0.9rem" }}>
                <strong>Wants to learn from you:</strong>{" "}
                {m.matchingSkills?.iCanTeachThem?.map((s) => s.skill_name).join(", ") || "—"}
              </div>

              <div style={{ display: "flex", gap: "0.65rem" }}>
                <Link to={`/students/${m.id}`} className="btn btn-primary btn-sm">
                  View Profile &amp; Send Swap Request
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </StudentLayout>
  );
}
