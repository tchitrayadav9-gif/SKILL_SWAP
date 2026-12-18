import React from "react";
import {
  Bot,
  Calendar,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Repeat,
  Sparkles,
  Star,
  UserCircle
} from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";

const studentLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/profile", label: "My Profile", icon: UserCircle },
  { to: "/discover", label: "Discover Students", icon: Compass },
  { to: "/matches", label: "My Matches", icon: Sparkles },
  { to: "/swaps", label: "Swap Requests", icon: Repeat },
  { to: "/sessions", label: "Learning Sessions", icon: Calendar },
  { to: "/resources", label: "Learning Resources", icon: GraduationCap },
  { to: "/notes", label: "Notes Library", icon: FileText },
  { to: "/reviews", label: "Ratings & Reviews", icon: Star },
  { to: "/roadmap", label: "AI Roadmap", icon: Bot }
];

export default function StudentLayout({ children }) {
  return (
    <DashboardLayout title="Student Workspace" links={studentLinks}>
      {children}
    </DashboardLayout>
  );
}
