import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, PlusCircle, Send, Sparkles } from "lucide-react";
import StudentLayout from "./StudentLayout";
import { aiApi, catalogApi, getErrorMessage, skillRequestApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function AiRoadmapPage() {
  const { showError, showSuccess } = useAuth();
  const [goal, setGoal] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [weeklyHours, setWeeklyHours] = useState("6 hours/week");
  const [duration, setDuration] = useState("3 months");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const [categories, setCategories] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [reqSkillName, setReqSkillName] = useState("");
  const [reqCategory, setReqCategory] = useState("Programming");
  const [reqDifficulty, setReqDifficulty] = useState("Beginner");
  const [reqReason, setReqReason] = useState("");
  const [requesting, setRequesting] = useState(false);

  async function loadExtras() {
    try {
      const [catRes, reqRes] = await Promise.all([
        catalogApi.getCategories(),
        skillRequestApi.mine()
      ]);
      const cats = catRes.data.data.categories || [];
      setCategories(cats);
      if (cats.length && !cats.some((c) => c.category_name === reqCategory)) {
        setReqCategory(cats[0].category_name);
      }
      setMyRequests(reqRes.data.data.requests || []);
    } catch {
      // Non-fatal on page mount
    }
  }

  useEffect(() => {
    loadExtras();
  }, []);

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

  async function handleSkillRequestSubmit(event) {
    event.preventDefault();
    setRequesting(true);
    try {
      await skillRequestApi.create({
        skillName: reqSkillName,
        categoryName: reqCategory,
        difficultyLevel: reqDifficulty,
        reason: reqReason,
        sourceGoal: goal
      });
      showSuccess(`Requested "${reqSkillName}" — admin will review and add it to the catalog!`);
      setReqSkillName("");
      setReqReason("");
      await loadExtras();
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setRequesting(false);
    }
  }

  async function handleQuickStepRequest(stepSkill) {
    setReqSkillName(stepSkill);
    setReqDifficulty(level);
    setReqReason(goal ? `Needed for AI roadmap goal: ${goal}` : "Suggested by AI roadmap");
    document.getElementById("request-skill-form")?.scrollIntoView({ behavior: "smooth" });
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
                {!step.catalogSkillId && (
                  <div style={{ marginTop: "0.65rem", paddingTop: "0.6rem", borderTop: "1px solid var(--border)" }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ fontSize: "0.8rem", padding: "0.3rem 0.65rem" }}
                      onClick={() => handleQuickStepRequest(step.skill)}
                    >
                      <PlusCircle size={14} /> Not in SkillSwap catalog yet — Request Admin to Add
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div id="request-skill-form" className="card" style={{ marginTop: "1.5rem" }}>
        <h2 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <PlusCircle size={20} color="#4F46E5" /> Want a New Language or Skill Added?
        </h2>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>
          If you want to learn a programming language, tool, or subject not yet in SkillSwap, send a request to the admin. Once approved, it becomes available for profiles and peer swaps!
        </p>

        <form onSubmit={handleSkillRequestSubmit}>
          <div className="grid grid-3">
            <div className="form-group">
              <label htmlFor="req-skill-name">Language / Skill Name</label>
              <input
                id="req-skill-name"
                className="input"
                required
                minLength={2}
                maxLength={80}
                placeholder="e.g. Docker, TypeScript, Go, AWS"
                value={reqSkillName}
                onChange={(e) => setReqSkillName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="req-skill-cat">Category</label>
              <select
                id="req-skill-cat"
                className="select"
                value={reqCategory}
                onChange={(e) => setReqCategory(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.category_id} value={cat.category_name}>
                    {cat.category_name}
                  </option>
                ))}
                <option value="DevOps & Cloud">DevOps &amp; Cloud</option>
                <option value="Cybersecurity">Cybersecurity</option>
                <option value="Mobile Development">Mobile Development</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="req-skill-diff">Difficulty Level</label>
              <select
                id="req-skill-diff"
                className="select"
                value={reqDifficulty}
                onChange={(e) => setReqDifficulty(e.target.value)}
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="req-skill-reason">Why do you want to learn this? (optional)</label>
            <input
              id="req-skill-reason"
              className="input"
              maxLength={400}
              placeholder="e.g. Preparing for DevOps internships and want to find peers who know Docker"
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={requesting}>
            <Send size={16} /> {requesting ? "Sending Request..." : "Request Admin to Add Skill"}
          </button>
        </form>

        {myRequests.length > 0 && (
          <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>
            <h3 style={{ margin: "0 0 0.65rem", fontSize: "1rem" }}>My Skill Requests</h3>
            <div style={{ display: "grid", gap: "0.55rem" }}>
              {myRequests.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                    flexWrap: "wrap",
                    padding: "0.6rem 0.85rem",
                    border: "1px solid var(--border)",
                    borderRadius: "10px",
                    background: "var(--bg)"
                  }}
                >
                  <div>
                    <strong>{item.skillName}</strong>{" "}
                    <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                      ({item.categoryName} · {item.difficultyLevel})
                    </span>
                    {item.adminNote && (
                      <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: "0.2rem" }}>
                        Admin note: {item.adminNote}
                      </div>
                    )}
                  </div>
                  <span
                    className={`badge ${
                      item.status === "approved"
                        ? "badge-green"
                        : item.status === "rejected"
                          ? "badge-red"
                          : "badge-amber"
                    }`}
                  >
                    {item.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
