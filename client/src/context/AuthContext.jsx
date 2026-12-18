import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext(null);

function isTokenFresh(token) {
  if (!token) return false;
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return false;
    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function getSavedUser() {
  try {
    const token = localStorage.getItem("skillswap-token");
    if (!isTokenFresh(token)) {
      localStorage.removeItem("skillswap-token");
      localStorage.removeItem("skillswap-user");
      return null;
    }
    return JSON.parse(localStorage.getItem("skillswap-user") || "null");
  } catch {
    localStorage.removeItem("skillswap-token");
    localStorage.removeItem("skillswap-user");
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser);
  const [toast, setToast] = useState({ type: "", text: "" });

  const showSuccess = useCallback((text) => {
    setToast({ type: "success", text });
  }, []);

  const showError = useCallback((text) => {
    setToast({ type: "error", text });
  }, []);

  const clearToast = useCallback(() => {
    setToast({ type: "", text: "" });
  }, []);

  const saveSession = useCallback(({ token, user: nextUser }) => {
    localStorage.setItem("skillswap-token", token);
    localStorage.setItem("skillswap-user", JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("skillswap-token");
    localStorage.removeItem("skillswap-user");
    setUser(null);
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      logout();
      setToast({ type: "error", text: "Your session expired. Please sign in again." });
    }
    window.addEventListener("skillswap-unauthorized", handleUnauthorized);
    return () => window.removeEventListener("skillswap-unauthorized", handleUnauthorized);
  }, [logout]);

  const value = useMemo(
    () => ({ user, toast, showSuccess, showError, clearToast, saveSession, logout }),
    [user, toast, showSuccess, showError, clearToast, saveSession, logout]
  );

  return (
    <AuthContext.Provider value={value}>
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
