import React from "react";

export function LoadingState({ text = "Loading..." }) {
  return (
    <div className="card" style={{ textAlign: "center", padding: "2rem", color: "var(--muted)" }}>
      {text}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="card" style={{ textAlign: "center", padding: "2.25rem 1.5rem" }}>
      <h3 style={{ margin: "0 0 0.4rem" }}>{title}</h3>
      {description && <p style={{ color: "var(--muted)", margin: "0 0 1rem" }}>{description}</p>}
      {action}
    </div>
  );
}
