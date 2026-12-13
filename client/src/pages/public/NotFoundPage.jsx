import React from "react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="container" style={{ textAlign: "center", padding: "4rem 1rem" }}>
      <div className="card" style={{ maxWidth: "480px", margin: "0 auto" }}>
        <h1 style={{ fontSize: "2.5rem", margin: "0 0 0.5rem", color: "var(--primary)" }}>404</h1>
        <h2 style={{ margin: "0 0 0.5rem" }}>Page Not Found</h2>
        <p style={{ color: "var(--muted)", marginBottom: "1.5rem" }}>
          The page you are looking for does not exist or has moved.
        </p>
        <Link to="/" className="btn btn-primary">Back to Home</Link>
      </div>
    </div>
  );
}
