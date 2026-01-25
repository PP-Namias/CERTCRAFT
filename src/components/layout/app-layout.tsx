"use client";

import { ReactNode } from "react";
import SidebarNav from "./sidebar-nav";
import { usePathname } from "next/navigation";

interface AppLayoutProps {
  readonly children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  
  // Don't show sidebar on login or landing page
  const showSidebar = pathname !== "/login" && pathname !== "/";

  return (
    <div className="min-h-screen bg-linear-to-br from-(--primary-50) via-(--neutral-50) to-(--accent-50) dark:from-(--primary-950) dark:via-(--neutral-950) dark:to-(--neutral-900) relative overflow-x-hidden">
      {/* Subtle Grid Pattern Background */}
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02] pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full" style={{
          backgroundImage: `linear-gradient(var(--neutral-300) 1px, transparent 1px), linear-gradient(90deg, var(--neutral-300) 1px, transparent 1px)`,
          backgroundSize: '20px 20px'
        }}></div>
      </div>

      {/* Floating Shapes */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-(--primary-200) dark:bg-(--primary-900) rounded-full mix-blend-multiply dark:mix-blend-soft-light filter blur-3xl opacity-30 animate-[pulse_8s_ease-in-out_infinite] pointer-events-none"></div>
      <div className="absolute top-40 right-10 w-96 h-96 bg-(--accent-200) dark:bg-(--accent-900) rounded-full mix-blend-multiply dark:mix-blend-soft-light filter blur-3xl opacity-30 animate-[pulse_10s_ease-in-out_infinite_2s] pointer-events-none"></div>
      <div className="absolute bottom-20 left-1/2 w-96 h-96 bg-(--primary-300) dark:bg-(--primary-800) rounded-full mix-blend-multiply dark:mix-blend-soft-light filter blur-3xl opacity-20 animate-[pulse_12s_ease-in-out_infinite_4s] pointer-events-none"></div>

      {/* Sidebar */}
      {showSidebar && <SidebarNav />}

      {/* Main Content */}
      <div className={`min-h-screen ${showSidebar ? 'lg:pl-20 pb-20 lg:pb-0' : ''}`}>
        {children}
      </div>
    </div>
  );
}
