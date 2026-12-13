import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function DashboardLayout({ title, links, children }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="dashboard-layout">
      <aside className="sidebar" aria-label="Dashboard sidebar">
        <div className="sidebar-heading">{title}</div>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
            >
              {Icon && <Icon size={17} />}
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button type="button" onClick={handleLogout} className="sidebar-link" style={{ color: "var(--error)" }}>
          <LogOut size={17} />
          <span>Logout</span>
        </button>
      </aside>
      <main className="dashboard-main">{children}</main>
    </div>
  );
}
