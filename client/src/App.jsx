import React from "react";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Toast from "./components/Toast";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <AuthProvider>
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        <Navbar />
        <Toast />
        <div style={{ flex: 1 }}>
          <AppRoutes />
        </div>
        <footer className="site-footer">
          SkillSwap · Free Peer-to-Peer Student Learning Platform
        </footer>
      </div>
    </AuthProvider>
  );
}
