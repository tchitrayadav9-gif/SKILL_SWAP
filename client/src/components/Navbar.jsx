import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, LogOut, ShieldCheck, Sparkles, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <Sparkles size={22} />
          <span>SkillSwap</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          <Link to="/" className="nav-link">Home</Link>
          <Link to="/about" className="nav-link">About</Link>
          {!user ? (
            <>
              <Link to="/login" className="nav-link">Login</Link>
              <Link to="/register" className="nav-cta">Register Free</Link>
            </>
          ) : (
            <>
              <Link
                to={user.role === "admin" ? "/admin" : "/dashboard"}
                className="nav-link"
                style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
              >
                {user.role === "admin" ? <ShieldCheck size={16} /> : <BookOpen size={16} />}
                <span>{user.role === "admin" ? "Admin Panel" : "Dashboard"}</span>
              </Link>
              <span className="nav-link" style={{ opacity: 0.9, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <User size={15} /> {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="nav-cta"
                style={{ border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
              >
                <LogOut size={15} /> Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
