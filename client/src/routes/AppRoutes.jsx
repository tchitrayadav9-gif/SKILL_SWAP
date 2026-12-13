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
import ReviewsPage from "../pages/student/ReviewsPage";
import AiRoadmapPage from "../pages/student/AiRoadmapPage";

// Admin pages
import AdminDashboard from "../pages/admin/AdminDashboard";
import ManageUsersPage from "../pages/admin/ManageUsersPage";
import ManageCategoriesPage from "../pages/admin/ManageCategoriesPage";
import ManageSkillsPage from "../pages/admin/ManageSkillsPage";
import ManageSwapsPage from "../pages/admin/ManageSwapsPage";
import ManageNotesPage from "../pages/admin/ManageNotesPage";
import CsvImportPage from "../pages/admin/CsvImportPage";

export default function AppRoutes() {
  const { user } = useAuth();
  const homeRedirect = user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/login" element={user ? <Navigate to={homeRedirect} replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to={homeRedirect} replace /> : <RegisterPage />} />

      {/* Student protected routes */}
      <Route path="/dashboard" element={<ProtectedRoute allowedRoles={["student"]}><StudentDashboard /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute allowedRoles={["student", "admin"]}><MyProfilePage /></ProtectedRoute>} />
      <Route path="/discover" element={<ProtectedRoute allowedRoles={["student"]}><DiscoverStudentsPage /></ProtectedRoute>} />
      <Route path="/matches" element={<ProtectedRoute allowedRoles={["student"]}><MatchesPage /></ProtectedRoute>} />
      <Route path="/students/:id" element={<ProtectedRoute allowedRoles={["student", "admin"]}><StudentDetailPage /></ProtectedRoute>} />
      <Route path="/swaps" element={<ProtectedRoute allowedRoles={["student"]}><SwapRequestsPage /></ProtectedRoute>} />
      <Route path="/sessions" element={<ProtectedRoute allowedRoles={["student"]}><SessionsPage /></ProtectedRoute>} />
      <Route path="/notes" element={<ProtectedRoute allowedRoles={["student", "admin"]}><NotesLibraryPage /></ProtectedRoute>} />
      <Route path="/notes/upload" element={<ProtectedRoute allowedRoles={["student", "admin"]}><UploadNotePage /></ProtectedRoute>} />
      <Route path="/reviews" element={<ProtectedRoute allowedRoles={["student"]}><ReviewsPage /></ProtectedRoute>} />
      <Route path="/roadmap" element={<ProtectedRoute allowedRoles={["student"]}><AiRoadmapPage /></ProtectedRoute>} />

      {/* Admin protected routes */}
      <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute allowedRoles={["admin"]}><ManageUsersPage /></ProtectedRoute>} />
      <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={["admin"]}><ManageCategoriesPage /></ProtectedRoute>} />
      <Route path="/admin/skills" element={<ProtectedRoute allowedRoles={["admin"]}><ManageSkillsPage /></ProtectedRoute>} />
      <Route path="/admin/swaps" element={<ProtectedRoute allowedRoles={["admin"]}><ManageSwapsPage /></ProtectedRoute>} />
      <Route path="/admin/notes" element={<ProtectedRoute allowedRoles={["admin"]}><ManageNotesPage /></ProtectedRoute>} />
      <Route path="/admin/csv-import" element={<ProtectedRoute allowedRoles={["admin"]}><CsvImportPage /></ProtectedRoute>} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
