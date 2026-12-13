import React from "react";
import {
  BarChart3,
  BookOpen,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Repeat,
  Users
} from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";

const adminLinks = [
  { to: "/admin", label: "Overview", icon: BarChart3, end: true },
  { to: "/admin/users", label: "Manage Students", icon: Users },
  { to: "/admin/categories", label: "Skill Categories", icon: FolderTree },
  { to: "/admin/skills", label: "Manage Skills", icon: BookOpen },
  { to: "/admin/swaps", label: "Swap Requests", icon: Repeat },
  { to: "/admin/notes", label: "Notes Management", icon: FileText },
  { to: "/admin/csv-import", label: "CSV Import", icon: FileSpreadsheet }
];

export default function AdminLayout({ children }) {
  return (
    <DashboardLayout title="Admin Control Panel" links={adminLinks}>
      {children}
    </DashboardLayout>
  );
}
