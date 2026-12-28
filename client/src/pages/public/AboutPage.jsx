import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { catalogApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function AboutPage() {
  const { user } = useAuth();
  const [skills, setSkills] = useState([]);
  const [search, setSearch] = useState("");
  const dashboardPath = user?.role === "admin" ? "/admin" : "/dashboard";

  useEffect(() => {
    catalogApi.getSkills({ search })
      .then((res) => setSkills(res.data.data.skills || []))
      .catch(() => setSkills([]));
  }, [search]);

  return (
    <div className="container">
      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <h1 className="section-title">About SkillSwap</h1>
        <p style={{ color: "var(--muted)" }}>
          SkillSwap is a free peer-to-peer learning platform built for college students.
          Instead of paying for expensive courses, students trade what they already know
          for the skills they want to master next.
        </p>
        {!user ? (
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link to="/register" className="btn btn-primary">Join as a Student</Link>
            <Link to="/login" className="btn btn-outline">Login</Link>
          </div>
        ) : (
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link to={dashboardPath} className="btn btn-primary">Go to Dashboard</Link>
            {user.role === "student" && (
              <Link to="/matches" className="btn btn-outline">Find Matches</Link>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <div className="toolbar" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0 }}>Explore Available Skills</h2>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.9rem" }}>
              Browse all skills available for peer exchange.
            </p>
          </div>
          <input
            className="input"
            style={{ maxWidth: "280px" }}
            placeholder="Search skills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search skills"
          />
        </div>

        <div className="grid grid-3">
          {skills.map((skill) => (
            <div key={skill.skill_id} className="card" style={{ boxShadow: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                <strong>{skill.skill_name}</strong>
                <span className="badge badge-indigo">{skill.difficulty_level}</span>
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--secondary-dark)", fontWeight: 600, marginTop: "0.2rem" }}>
                {skill.category_name}
              </div>
              <p style={{ margin: "0.45rem 0 0", fontSize: "0.88rem", color: "var(--muted)" }}>
                {skill.description || "Peer exchange topic."}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
