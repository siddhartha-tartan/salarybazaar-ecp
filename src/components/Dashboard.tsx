import React, { useEffect, useMemo, useState } from "react";
import { AIHeroSection } from "./dashboard/AIHeroSection";
import { PreApprovedOffers } from "./dashboard/PreApprovedOffers";
import { GoalJourneys } from "./dashboard/GoalJourneys";
import { ProductMarketplace } from "./dashboard/ProductMarketplace";
import { AppLayout } from "./AppLayout";
import { PageTransition } from "./PageTransition";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, ListTodo } from "lucide-react";

interface DashboardProps {
  onLogout: () => void;
  onNavigate?: (page: 'dashboard' | 'orders' | 'agent') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onLogout, onNavigate }) => {
  const [chatExpanded, setChatExpanded] = useState(false);

  // Mock user data - in real app, this would come from API
  const userData = {
    name: "Aarav Mehta",
    company: "NovaTech Solutions Pvt. Ltd.",
    employeeId: "EMP12345",
    salary: 1450000,
    tenure: 4.2, // years
  };

  type HRNudge = {
    id: string;
    employeeId: string;
    employeeEmail: string;
    employeeName: string;
    type: string;
    title: string;
    message: string;
    createdAt: number;
    createdBy: string;
    acknowledgedAt?: number;
  };

  const NUDGES_KEY = "sb_hr_nudges_v1";

  const loadNudges = (): HRNudge[] => {
    try {
      const raw = localStorage.getItem(NUDGES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const [nudges, setNudges] = useState<HRNudge[]>(() => loadNudges());

  useEffect(() => {
    const refresh = () => setNudges(loadNudges());
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const myUnreadNudges = useMemo(() => {
    return nudges
      .filter((n) => !n.acknowledgedAt)
      .filter((n) => n.employeeId === userData.employeeId || n.employeeName === userData.name)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 10);
  }, [nudges, userData.employeeId, userData.name]);

  const [activeNudgeIndex, setActiveNudgeIndex] = useState(0);

  useEffect(() => {
    // Keep carousel index in range as nudges change (e.g., after Mark done)
    if (myUnreadNudges.length === 0) {
      setActiveNudgeIndex(0);
      return;
    }
    setActiveNudgeIndex((i) => Math.min(i, myUnreadNudges.length - 1));
  }, [myUnreadNudges.length]);

  const acknowledgeNudge = (id: string) => {
    const updated = nudges.map((n) => (n.id === id ? { ...n, acknowledgedAt: Date.now() } : n));
    localStorage.setItem(NUDGES_KEY, JSON.stringify(updated));
    setNudges(updated);
  };

  const doNow = (n: HRNudge) => {
    if (n.type === "topup-insurance") {
      localStorage.setItem("sb_finagent_autostart", "topup-insurance");
      onNavigate?.("agent");
      return;
    }
    if (n.type === "salary-account") {
      localStorage.setItem("sb_finagent_autostart", "bank-account");
      onNavigate?.("agent");
      return;
    }
    if (n.type === "sip") {
      localStorage.setItem("sb_finagent_autostart", "mutual-funds");
      onNavigate?.("agent");
      return;
    }
    if (n.type === "nps") {
      localStorage.setItem("sb_finagent_autostart", "nps");
      onNavigate?.("agent");
      return;
    }
    // default: open FinAgent
    onNavigate?.("agent");
  };

  return (
    <AppLayout 
      portal="employee"
      onLogout={onLogout} 
      currentPage="dashboard"
      onNavigate={onNavigate}
    >
      <PageTransition pageKey="dashboard">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-6">
          {/* AI Hero Section */}
          <AIHeroSection 
            userName={userData.name}
            onOpenChat={() => setChatExpanded(true)}
            onNavigate={onNavigate}
          />

          {/* HR To-dos (one at a time + carousel for others) */}
          {myUnreadNudges.length > 0 && (
            <Card className="p-4 sm:p-5 border border-gray-200 bg-white">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center flex-shrink-0">
                    <ListTodo className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">To-do from HR</p>
                    <p className="text-xs text-gray-600 truncate">Complete the next step for your benefits and setups</p>
                  </div>
                </div>

                {myUnreadNudges.length > 1 && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="px-2"
                      onClick={() =>
                        setActiveNudgeIndex((i) => (i - 1 + myUnreadNudges.length) % myUnreadNudges.length)
                      }
                      aria-label="Previous to-do"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="px-2"
                      onClick={() => setActiveNudgeIndex((i) => (i + 1) % myUnreadNudges.length)}
                      aria-label="Next to-do"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>

              {(() => {
                const n = myUnreadNudges[activeNudgeIndex];
                if (!n) return null;
                return (
                  <div className="mt-4 rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="inline-flex items-center gap-2 mb-1">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white border border-blue-200 text-blue-700 text-xs font-bold">
                            {activeNudgeIndex + 1}
                          </span>
                          <p className="text-sm font-semibold text-gray-900 truncate">{n.title}</p>
                        </div>
                        <p className="text-xs text-gray-700 leading-relaxed line-clamp-2">{n.message}</p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button size="sm" onClick={() => doNow(n)}>Do now</Button>
                        <Button size="sm" variant="outline" onClick={() => acknowledgeNudge(n.id)}>Mark done</Button>
                      </div>
                    </div>

                    {myUnreadNudges.length > 1 && (
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <p className="text-[11px] text-gray-500">
                          {activeNudgeIndex + 1} of {myUnreadNudges.length}
                        </p>
                        <div className="flex items-center gap-1">
                          {myUnreadNudges.slice(0, 6).map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setActiveNudgeIndex(idx)}
                              className={`h-1.5 rounded-full transition-all ${
                                idx === activeNudgeIndex ? "w-6 bg-blue-600" : "w-1.5 bg-blue-200"
                              }`}
                              aria-label={`Show to-do ${idx + 1}`}
                            />
                          ))}
                          {myUnreadNudges.length > 6 && (
                            <span className="text-[11px] text-gray-400 ml-1">+{myUnreadNudges.length - 6}</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </Card>
          )}

          {/* Pre-approved Offers */}
          <section>
            <PreApprovedOffers />
          </section>

          {/* Goal-based Journeys */}
          <section>
            <GoalJourneys />
          </section>

          {/* Product Marketplace */}
          <section>
            <ProductMarketplace />
          </section>
        </div>
        </div>
      </PageTransition>
    </AppLayout>
  );
};