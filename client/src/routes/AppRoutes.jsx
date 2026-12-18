import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import { useAuth } from "../context/AuthContext";

// Public pages
import LandingPage from "../pages/public/LandingPage";
import AboutPage from "../pages/public/AboutPage";
import LoginPage from "../pages/public/LoginPage";
import RegisterPage from "../pages/public/RegisterPage";
import NotFoundPage from "../pages/public/NotFoundPage";

// Student pages
import StudentDashboard from "../pages/student/StudentDashboard";
import MyProfilePage from "../pages/student/MyProfilePage";
import DiscoverStudentsPage from "../pages/student/DiscoverStudentsPage";
import MatchesPage from "../pages/student/MatchesPage";
import StudentDetailPage from "../pages/student/StudentDetailPage";
import SwapRequestsPage from "../pages/student/SwapRequestsPage";
import SessionsPage from "../pages/student/SessionsPage";
import NotesLibraryPage from "../pages/student/NotesLibraryPage";
import UploadNotePage from "../pages/student/UploadNotePage";
import LearningResourcesPage from "../pages/student/LearningResourcesPage";
import ReviewsPage from "../pages/student/ReviewsPage";
import AiRoadmapPage from "../pages/student/AiRoadmapPage";

export default function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />

      {/* Student protected routes (Admin UI lives in its own separate repository) */}
      <Route path="/dashboard" element={<ProtectedRoute allowedRoles={["student"]}><StudentDashboard /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute allowedRoles={["student"]}><MyProfilePage /></ProtectedRoute>} />
      <Route path="/discover" element={<ProtectedRoute allowedRoles={["student"]}><DiscoverStudentsPage /></ProtectedRoute>} />
      <Route path="/matches" element={<ProtectedRoute allowedRoles={["student"]}><MatchesPage /></ProtectedRoute>} />
      <Route path="/students/:id" element={<ProtectedRoute allowedRoles={["student"]}><StudentDetailPage /></ProtectedRoute>} />
      <Route path="/swaps" element={<ProtectedRoute allowedRoles={["student"]}><SwapRequestsPage /></ProtectedRoute>} />
      <Route path="/sessions" element={<ProtectedRoute allowedRoles={["student"]}><SessionsPage /></ProtectedRoute>} />
      <Route path="/notes" element={<ProtectedRoute allowedRoles={["student"]}><NotesLibraryPage /></ProtectedRoute>} />
      <Route path="/notes/upload" element={<ProtectedRoute allowedRoles={["student"]}><UploadNotePage /></ProtectedRoute>} />
      <Route path="/resources" element={<ProtectedRoute allowedRoles={["student"]}><LearningResourcesPage /></ProtectedRoute>} />
      <Route path="/reviews" element={<ProtectedRoute allowedRoles={["student"]}><ReviewsPage /></ProtectedRoute>} />
      <Route path="/roadmap" element={<ProtectedRoute allowedRoles={["student"]}><AiRoadmapPage /></ProtectedRoute>} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
