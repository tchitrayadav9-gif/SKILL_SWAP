import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { authApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    collegeName: "",
    department: "",
    academicYear: "2nd Year"
  });
  const [loading, setLoading] = useState(false);
  const { saveSession, showSuccess, showError } = useAuth();
  const navigate = useNavigate();

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      showError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const response = await authApi.register(form);
      saveSession(response.data.data);
      showSuccess("Account created! Complete your skill profile to see matches.");
      navigate("/profile");
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h1 className="section-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <UserPlus size={24} color="#14B8A6" /> Student Registration
        </h1>
        <p className="section-subtitle">Create your free student account in seconds.</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              className="input"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="Aarav Sharma"
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              className="input"
              required
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="aarav@college.edu"
            />
          </div>

          <div className="grid grid-2" style={{ gap: "0.75rem" }}>
            <div className="form-group">
              <label htmlFor="reg-pass">Password (min 8 chars)</label>
              <input
                id="reg-pass"
                type="password"
                className="input"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="reg-confirm">Confirm Password</label>
              <input
                id="reg-confirm"
                type="password"
                className="input"
                required
                minLength={8}
                value={form.confirmPassword}
                onChange={(e) => updateField("confirmPassword", e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-college">College Name</label>
            <input
              id="reg-college"
              className="input"
              required
              value={form.collegeName}
              onChange={(e) => updateField("collegeName", e.target.value)}
              placeholder="ABC Institute of Technology"
            />
          </div>

          <div className="grid grid-2" style={{ gap: "0.75rem" }}>
            <div className="form-group">
              <label htmlFor="reg-dept">Department</label>
              <input
                id="reg-dept"
                className="input"
                required
                value={form.department}
                onChange={(e) => updateField("department", e.target.value)}
                placeholder="CSE-AIML"
              />
            </div>
            <div className="form-group">
              <label htmlFor="reg-year">Academic Year</label>
              <select
                id="reg-year"
                className="select"
                value={form.academicYear}
                onChange={(e) => updateField("academicYear", e.target.value)}
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
            {loading ? "Creating account..." : "Register Free"}
          </button>
        </form>

        <p style={{ marginTop: "1.1rem", textAlign: "center", fontSize: "0.92rem", color: "var(--muted)" }}>
          Already registered? <Link to="/login" style={{ color: "var(--primary)", fontWeight: 700 }}>Login here</Link>
        </p>
      </div>
    </div>
  );
}
