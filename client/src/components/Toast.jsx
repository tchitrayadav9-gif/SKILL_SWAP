import React, { useEffect } from "react";
import { X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Toast() {
  const { toast, clearToast } = useAuth();

  useEffect(() => {
    if (!toast.text) return undefined;
    const timer = setTimeout(clearToast, 4500);
    return () => clearTimeout(timer);
  }, [toast.text, clearToast]);

  if (!toast.text) return null;

  return (
    <div
      className={`toast ${toast.type === "error" ? "toast-error" : "toast-success"}`}
      role="status"
      aria-live="polite"
    >
      <span>{toast.text}</span>
      <button
        type="button"
        onClick={clearToast}
        aria-label="Close notification"
        style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", padding: 0 }}
      >
        <X size={16} />
      </button>
    </div>
  );
}
