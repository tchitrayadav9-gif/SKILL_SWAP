import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Bot, Sparkles } from "lucide-react";
import StudentLayout from "./StudentLayout";
import { aiApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function AiRoadmapPage() {
  const { showError } = useAuth();
  const [goal, setGoal] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [weeklyHours, setWeeklyHours] = useState("6 hours/week");
  const [duration, setDuration] = useState("3 months");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function handleGenerate(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await aiApi.generateRoadmap({
        goal,
        experienceLevel: level,
        availableTime: weeklyHours,
        preferredDuration: duration
      });
      setResult(res.data.data);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <StudentLayout>
      <h1 className="section-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <Bot size={26} color="#4F46E5" /> AI Learning Roadmap
      </h1>
      <p className="section-subtitle">
        Powered by Google Gemini AI on our backend — enter your goal to get a step-by-step skill plan and SkillSwap mentors.
      </p>

      <form onSubmit={handleGenerate} className="card" style={{ marginBottom: "1.5rem" }}>
        <div className="form-group">
          <label htmlFor="ai-goal">Your Learning Goal</label>
          <input
            id="ai-goal"
            className="input"
            required
            minLength={5}
            maxLength={300}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. I want to become a full-stack web developer in three months"
          />
        </div>
        <div className="grid grid-3">
          <div className="form-group">
            <label htmlFor="ai-level">Current Experience</label>
            <select id="ai-level" className="select" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="ai-time">Available Time</label>
            <input
              id="ai-time"
              className="input"
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="ai-dur">Preferred Duration</label>
            <input
              id="ai-dur"
              className="input"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          <Sparkles size={17} /> {loading ? "Generating Roadmap..." : "Generate AI Roadmap"}
        </button>
      </form>

      {result && (
        <div>
          <div style={{ marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <span className={`badge ${result.source === "sample" ? "badge-amber" : "badge-indigo"}`}>
              {result.source === "sample"
                ? "Sample Fallback Roadmap (Gemini API unavailable)"
                : "AI-Generated Recommendation (Gemini)"}
            </span>
            {result.roadmap?.estimatedDuration && (
              <span className="badge badge-teal">Estimated: {result.roadmap.estimatedDuration}</span>
            )}
          </div>

          <div className="grid grid-2">
            {(result.roadmap?.steps || []).map((step, idx) => (
              <div key={idx} className="card card-hover">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="badge badge-indigo">Step {step.order || idx + 1}</span>
                  {step.duration && <span style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{step.duration}</span>}
                </div>
                <h3 style={{ margin: "0.6rem 0 0.35rem" }}>{step.skill}</h3>
                {step.beginnerConcepts?.length > 0 && (
                  <div style={{ fontSize: "0.86rem", marginBottom: "0.3rem" }}>
                    <strong>Beginner:</strong> {step.beginnerConcepts.join(", ")}
                  </div>
                )}
                {step.intermediateConcepts?.length > 0 && (
                  <div style={{ fontSize: "0.86rem", marginBottom: "0.3rem" }}>
                    <strong>Intermediate:</strong> {step.intermediateConcepts.join(", ")}
                  </div>
                )}
                {step.activities?.length > 0 && (
                  <div style={{ fontSize: "0.86rem", color: "var(--muted)", marginBottom: "0.3rem" }}>
                    <strong>Practice:</strong> {step.activities.join("; ")}
                  </div>
                )}
                {step.miniProject && (
                  <div style={{ fontSize: "0.86rem", color: "var(--secondary-dark)", fontWeight: 600 }}>
                    Mini-Project: {step.miniProject}
                  </div>
                )}
                {step.matchedMentors?.length > 0 && (
                  <div style={{ marginTop: "0.65rem", paddingTop: "0.6rem", borderTop: "1px solid var(--border)" }}>
                    <div style={{ fontSize: "0.8rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                      SkillSwap Students Teaching This:
                    </div>
                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      {step.matchedMentors.map((mentor) => (
                        <Link key={mentor.id} to={`/students/${mentor.id}`} className="badge badge-green">
                          {mentor.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
