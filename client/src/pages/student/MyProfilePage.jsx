import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StudentLayout from "./StudentLayout";
import StarRating from "../../components/StarRating";
import { LoadingState } from "../../components/StateBoxes";
import { catalogApi, getErrorMessage, studentApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function MyProfilePage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [catalogSkills, setCatalogSkills] = useState([]);
  const [stats, setStats] = useState({ rating: null, completedExchanges: 0 });
  const [form, setForm] = useState({
    name: "",
    collegeName: "",
    department: "",
    academicYear: "",
    bio: "",
    availability: "",
    preferredLearningMode: "",
    profilePicture: "",
    skillsKnown: [],
    skillsWanted: []
  });

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [profileRes, skillsRes] = await Promise.all([
          studentApi.getMyProfile(),
          catalogApi.getSkills()
        ]);
        const user = profileRes.data.data.user;
        setCatalogSkills(skillsRes.data.data.skills || []);
        setStats({
          rating: user.rating,
          completedExchanges: user.completedExchanges || 0
        });
        setForm({
          name: user.name || "",
          collegeName: user.collegeName || "",
          department: user.department || "",
          academicYear: user.academicYear || "",
          bio: user.bio || "",
          availability: user.availability || "",
          preferredLearningMode: user.preferredLearningMode || "",
          profilePicture: user.profilePicture || "",
          skillsKnown: (user.skillsKnown || []).map((s) => s.skill_id || s.id),
          skillsWanted: (user.skillsWanted || []).map((s) => s.skill_id || s.id)
        });
      } catch (error) {
        showError(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [showError]);

  function toggleSkill(listKey, skillId) {
    setForm((prev) => {
      const exists = prev[listKey].includes(skillId);
      const next = exists
        ? prev[listKey].filter((id) => id !== skillId)
        : [...prev[listKey], skillId];
      return { ...prev, [listKey]: next };
    });
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await studentApi.updateMyProfile(form);
      showSuccess("Profile updated! Your matches are now refreshed.");
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <StudentLayout>
        <LoadingState text="Loading your profile..." />
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: "0.2rem" }}>My Skill Profile</h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>
            Select skills from the SQLite catalog so matching students can find you.
          </p>
        </div>
        <div className="card" style={{ padding: "0.65rem 1rem", display: "flex", gap: "1rem", alignItems: "center" }}>
          <StarRating rating={stats.rating?.average} count={stats.rating?.count} />
          <span className="badge badge-teal">{stats.completedExchanges} Completed Swaps</span>
        </div>
      </div>

      <form onSubmit={handleSave} className="card">
        <div className="grid grid-2">
          <div className="form-group">
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="prof-college">College Name</label>
            <input
              id="prof-college"
              className="input"
              required
              value={form.collegeName}
              onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="prof-dept">Department</label>
            <input
              id="prof-dept"
              className="input"
              required
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="prof-year">Academic Year</label>
            <select
              id="prof-year"
              className="select"
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
            >
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="prof-avail">Availability</label>
            <input
              id="prof-avail"
              className="input"
              placeholder="e.g. Weekdays 6 PM - 8 PM"
              value={form.availability}
              onChange={(e) => setForm({ ...form, availability: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="prof-mode">Preferred Learning Mode</label>
            <select
              id="prof-mode"
              className="select"
              value={form.preferredLearningMode}
              onChange={(e) => setForm({ ...form, preferredLearningMode: e.target.value })}
            >
              <option value="">Any</option>
              <option value="Online">Online</option>
              <option value="In person">In person</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="prof-bio">Short Biography</label>
          <textarea
            id="prof-bio"
            rows={3}
            className="textarea"
            maxLength={500}
            placeholder="Tell fellow students what you enjoy learning and teaching..."
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Skills I Know (Click to select)</label>
          <div className="chip-grid">
            {catalogSkills.map((skill) => {
              const id = skill.skill_id;
              const selected = form.skillsKnown.includes(id);
              return (
                <button
                  key={`known-${id}`}
                  type="button"
                  onClick={() => toggleSkill("skillsKnown", id)}
                  className={`skill-toggle${selected ? " selected-known" : ""}`}
                >
                  {skill.skill_name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-group">
          <label>Skills I Want to Learn (Click to select)</label>
          <div className="chip-grid">
            {catalogSkills.map((skill) => {
              const id = skill.skill_id;
              const selected = form.skillsWanted.includes(id);
              return (
                <button
                  key={`want-${id}`}
                  type="button"
                  onClick={() => toggleSkill("skillsWanted", id)}
                  className={`skill-toggle${selected ? " selected-wanted" : ""}`}
                >
                  {skill.skill_name}
                </button>
              );
            })}
          </div>
          <p style={{ margin: "0.45rem 0 0", fontSize: "0.84rem", color: "var(--muted)" }}>
            Want to learn a language or subject that is not listed here?{" "}
            <Link to="/roadmap#request-skill-form" style={{ color: "var(--primary)", fontWeight: 600 }}>
              Request Admin to add a new skill
            </Link>
            .
          </p>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </StudentLayout>
  );
}
