import React, { useState } from "react";
import { AppLayout } from "./AppLayout";
import { HRContent } from "./HRContent";
import { HRLogin, HRLoginMode } from "./HRLogin";
import { CorporateOnboardAgent } from "./CorporateOnboardAgent";

interface HRProps {
  onLogout: () => void;
  page?: "login" | "overview" | "employees" | "benefits" | "nps" | "onboard";
  onNavigate?: (page: "login" | "overview" | "employees" | "benefits" | "nps" | "onboard") => void;
  onSwitchToEmployeeLogin?: () => void;
}

export const HR: React.FC<HRProps> = ({ onLogout, page = "overview", onNavigate, onSwitchToEmployeeLogin }) => {
  const [activeTab, setActiveTab] = useState<string>(page === "login" ? "overview" : page);
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem("hr_isAuthenticated") === "true");
  const [hrMode, setHrMode] = useState<HRLoginMode>(() => (localStorage.getItem("hr_mode") as HRLoginMode) || "existing");
  const [onboardingComplete, setOnboardingComplete] = useState(() => localStorage.getItem("hr_onboarding_complete") === "true");

  const handleLogin = (mode: HRLoginMode) => {
    setIsAuthenticated(true);
    localStorage.setItem("hr_isAuthenticated", "true");
    setHrMode(mode);
    localStorage.setItem("hr_mode", mode);
    // If the user logs in as a "new corporate HR", force the onboarding gate.
    // (This avoids skipping onboarding due to a previously persisted completion flag.)
    if (mode === "new") {
      setOnboardingComplete(false);
      localStorage.removeItem("hr_onboarding_complete");
    }
    onNavigate?.(mode === "new" ? "onboard" : "overview");
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem("hr_isAuthenticated");
    onLogout();
  };

  // Keep local activeTab aligned with external page (path-driven)
  React.useEffect(() => {
    if (page && page !== "login") setActiveTab(page);
  }, [page]);

  if (!isAuthenticated || page === "login") {
    return <HRLogin onLogin={handleLogin} onSwitchToEmployee={onSwitchToEmployeeLogin} />;
  }

  // Gate: new corporate HR only sees onboarding until completion
  if (hrMode === "new" && !onboardingComplete) {
    return (
      <AppLayout
        portal="hr"
        navVariant="onboarding"
        onLogout={handleLogout}
        currentPage="onboard"
        onNavigate={() => onNavigate?.("onboard")}
      >
        <div className="h-full px-4 sm:px-6 lg:px-8 py-6">
          <CorporateOnboardAgent
            onComplete={() => {
              setOnboardingComplete(true);
              localStorage.setItem("hr_onboarding_complete", "true");
              onNavigate?.("overview");
            }}
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      portal="hr"
      onLogout={handleLogout}
      currentPage={activeTab === "nps" ? "benefits" : activeTab}
      onNavigate={(tab: string) => onNavigate?.(tab as any)}
    >
      <HRContent activeTab={activeTab} onTabChange={(t) => onNavigate?.(t as any)} />
    </AppLayout>
  );
};
