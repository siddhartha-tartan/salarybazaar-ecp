import React from "react";
import { Sidebar } from "./Sidebar";

interface AppLayoutProps {
  portal: "employee" | "hr";
  children: React.ReactNode;
  onLogout: () => void;
  currentPage?: string;
  onNavigate?: (page: any) => void;
  navVariant?: "full" | "onboarding";
}

export const AppLayout: React.FC<AppLayoutProps> = ({ 
  portal,
  children, 
  onLogout, 
  currentPage,
  onNavigate,
  navVariant = "full",
}) => {
  // Mock user data - in real app, this would come from API/context
  const userData = {
    name: "Aarav Mehta",
    company: "NovaTech Solutions Pvt. Ltd.",
    employeeId: "EMP12345",
    salary: 1450000,
    tenure: 4.2,
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gradient-to-br from-purple-50/60 via-white to-fuchsia-50/50 dark:from-gray-900 dark:to-gray-800">
      {/* Sidebar */}
      <Sidebar 
        portal={portal}
        user={userData} 
        onLogout={onLogout} 
        currentPage={currentPage}
        onNavigate={onNavigate}
        navVariant={navVariant}
      />

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
};

