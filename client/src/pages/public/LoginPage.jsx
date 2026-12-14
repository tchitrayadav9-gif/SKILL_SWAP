import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { authApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { saveSession, showSuccess, showError } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await authApi.login({ email, password });
      const data = response.data.data;
      if (data.user.role !== "student") {
        showError("Administrator accounts must sign in on the dedicated SkillSwap Admin Portal.");
        return;
      }
      saveSession(data);
      showSuccess(`Welcome back, ${data.user.name}!`);
      navigate("/dashboard");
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
          <LogIn size={24} color="#4F46E5" /> Student Sign In
        </h1>
        <p className="section-subtitle">Access your skill matches, sessions, notes, and roadmap.</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              className="input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="input"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <p style={{ marginTop: "1.1rem", textAlign: "center", fontSize: "0.92rem", color: "var(--muted)" }}>
          New to SkillSwap? <Link to="/register" style={{ color: "var(--primary)", fontWeight: 700 }}>Create a student account</Link>
        </p>
      </div>
    </div>
  );
}
