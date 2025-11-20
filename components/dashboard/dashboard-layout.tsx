"use client";

import { User } from "@supabase/supabase-js";
import { Database } from "@/lib/types/database.types";
import { ModernSidebar } from "./modern-sidebar";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface DashboardLayoutProps {
  user: User;
  profile: Profile | null;
  children: React.ReactNode;
  currentPage?: string;
}

export function DashboardLayout({
  user,
  profile,
  children,
  currentPage = "dashboard",
}: DashboardLayoutProps) {
  return (
    <div className="flex h-screen bg-background">
      {/* Modern Fixed Sidebar */}
      <ModernSidebar user={user} profile={profile} currentPage={currentPage} />

      {/* Main Content with left margin to account for fixed sidebar */}
      <main className="flex-1 overflow-auto bg-background ml-64">
        {children}
      </main>
    </div>
  );
}
