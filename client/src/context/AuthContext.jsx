import React, { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("skillswap-user") || "null");
  } catch {
    localStorage.removeItem("skillswap-user");
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser);
  const [toast, setToast] = useState({ type: "", text: "" });

  function showSuccess(text) {
    setToast({ type: "success", text });
  }

  function showError(text) {
    setToast({ type: "error", text });
  }

  function clearToast() {
    setToast({ type: "", text: "" });
  }

  function saveSession({ token, user: nextUser }) {
    localStorage.setItem("skillswap-token", token);
    localStorage.setItem("skillswap-user", JSON.stringify(nextUser));
    setUser(nextUser);
  }

  function logout() {
    localStorage.removeItem("skillswap-token");
    localStorage.removeItem("skillswap-user");
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        toast,
        showSuccess,
        showError,
        clearToast,
        saveSession,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
