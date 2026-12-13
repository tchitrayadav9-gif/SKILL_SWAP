import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import StudentLayout from "./StudentLayout";
import StarRating from "../../components/StarRating";
import { LoadingState } from "../../components/StateBoxes";
import { getErrorMessage, reviewApi, studentApi, swapApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function StudentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState(null);
  const [me, setMe] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [offeredSkillId, setOfferedSkillId] = useState("");
  const [wantedSkillId, setWantedSkillId] = useState("");
  const [message, setMessage] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTime, setSessionTime] = useState("18:00");
  const [sessionDuration, setSessionDuration] = useState(60);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [studentRes, meRes, reviewsRes] = await Promise.all([
          studentApi.getStudentById(id),
          studentApi.getMyProfile(),
          reviewApi.getForStudent(id)
        ]);
        const target = studentRes.data.data.user;
        const current = meRes.data.data.user;
        setStudent(target);
        setMe(current);
        setReviews(reviewsRes.data.data.reviews || []);

        if (current.skillsKnown?.length) {
          setOfferedSkillId(String(current.skillsKnown[0].skill_id));
        }
        if (target.skillsKnown?.length) {
          setWantedSkillId(String(target.skillsKnown[0].skill_id));
        }
      } catch (error) {
        showError(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, showError]);

  async function handleSendRequest(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await swapApi.create({
        toUserId: id,
        offeredSkillId: Number(offeredSkillId),
        wantedSkillId: Number(wantedSkillId),
        message,
        sessionDate: sessionDate || undefined,
        sessionTime,
        sessionDuration: Number(sessionDuration)
      });
      showSuccess("Swap request sent!");
      navigate("/swaps");
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <StudentLayout>
        <LoadingState text="Loading student profile..." />
      </StudentLayout>
    );
  }

  if (!student) {
    return (
      <StudentLayout>
        <div className="card">Student profile was not found.</div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="grid grid-2">
        <div className="card">
          <h1 className="section-title" style={{ marginBottom: "0.2rem" }}>{student.name}</h1>
          <p style={{ color: "var(--muted)", marginTop: 0 }}>
            {student.collegeName} · {student.department} ({student.academicYear})
          </p>
          <StarRating rating={student.rating?.average} count={student.rating?.count} />
          <p style={{ marginTop: "1rem" }}>{student.bio || "No bio added yet."}</p>

          <div style={{ fontSize: "0.9rem", marginBottom: "0.75rem" }}>
            <strong>Availability:</strong> {student.availability || "Flexible"}{" "}
            {student.preferredLearningMode && `· Mode: ${student.preferredLearningMode}`}
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <strong>Skills They Teach:</strong>
            <div className="chip-grid" style={{ marginTop: "0.35rem" }}>
              {(student.skillsKnown || []).map((s) => (
                <span key={s.skill_id} className="badge badge-indigo">{s.skill_name}</span>
              ))}
            </div>
          </div>

          <div>
            <strong>Skills They Want to Learn:</strong>
            <div className="chip-grid" style={{ marginTop: "0.35rem" }}>
              {(student.skillsWanted || []).map((s) => (
                <span key={s.skill_id} className="badge badge-teal">{s.skill_name}</span>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSendRequest} className="card">
          <h2 style={{ marginTop: 0 }}>Send Swap Request</h2>
          <div className="form-group">
            <label htmlFor="swap-offer">Skill I Will Teach</label>
            <select
              id="swap-offer"
              className="select"
              required
              value={offeredSkillId}
              onChange={(e) => setOfferedSkillId(e.target.value)}
            >
              {(me?.skillsKnown || []).map((s) => (
                <option key={s.skill_id} value={s.skill_id}>{s.skill_name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="swap-want">Skill I Want to Learn from {student.name}</label>
            <select
              id="swap-want"
              className="select"
              required
              value={wantedSkillId}
              onChange={(e) => setWantedSkillId(e.target.value)}
            >
              {(student.skillsKnown || []).map((s) => (
                <option key={s.skill_id} value={s.skill_id}>{s.skill_name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-3" style={{ gap: "0.6rem" }}>
            <div className="form-group">
              <label htmlFor="swap-date">Preferred Date</label>
              <input
                id="swap-date"
                type="date"
                className="input"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="swap-time">Time</label>
              <input
                id="swap-time"
                type="time"
                className="input"
                value={sessionTime}
                onChange={(e) => setSessionTime(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="swap-dur">Minutes</label>
              <input
                id="swap-dur"
                type="number"
                min={15}
                max={240}
                className="input"
                value={sessionDuration}
                onChange={(e) => setSessionDuration(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="swap-msg">Personal Message</label>
            <textarea
              id="swap-msg"
              rows={3}
              className="textarea"
              placeholder="Introduce yourself and suggest topics to cover..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || !offeredSkillId || !wantedSkillId}
          >
            {submitting ? "Sending..." : "Send Swap Request"}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: "1.25rem" }}>
        <h2 style={{ marginTop: 0 }}>Recent Reviews ({reviews.length})</h2>
        {!reviews.length ? (
          <p style={{ color: "var(--muted)", margin: 0 }}>No reviews yet for this student.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {reviews.map((r) => (
              <div key={r._id} style={{ padding: "0.75rem", border: "1px solid var(--border)", borderRadius: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{r.reviewer?.name || "Student"}</strong>
                  <StarRating rating={r.rating} />
                </div>
                <p style={{ margin: "0.4rem 0 0", color: "var(--text)" }}>{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
