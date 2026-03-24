import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Login } from "./components/Login";
import { Dashboard } from "./components/Dashboard";
import { Orders } from "./components/Orders";
import { HR } from "./components/HR";
import { Agent } from "./components/Agent";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";

type EmployeePage = "login" | "dashboard" | "orders" | "agent";
type HRPage = "login" | "overview" | "employees" | "benefits" | "nps" | "onboard";

function normalizePathname(pathname: string) {
  // Remove trailing slash except root
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

function usePathRouter() {
  const [pathname, setPathname] = useState<string>(() => normalizePathname(window.location.pathname));

  useEffect(() => {
    const onPopState = () => setPathname(normalizePathname(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const next = normalizePathname(to);
    const curr = normalizePathname(window.location.pathname);
    if (next === curr) return;
    window.history.pushState({}, "", next);
    setPathname(next);
  }, []);

  return { pathname, navigate };
}

function Landing({ onGoEmployee, onGoHR }: { onGoEmployee: () => void; onGoHR: () => void }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Wipro Corporate Pro</h1>
          <p className="text-gray-600 mt-2">Choose a portal to continue</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 hover:shadow-lg transition-shadow">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Employee Portal</h2>
            <p className="text-sm text-gray-600 mb-5">Login to access Dashboard, FinAgent and My Orders.</p>
            <Button className="w-full" onClick={onGoEmployee}>
              Go to Employee Login
            </Button>
          </Card>
          <Card className="p-6 hover:shadow-lg transition-shadow">
            <h2 className="text-xl font-bold text-gray-900 mb-2">HR Portal</h2>
            <p className="text-sm text-gray-600 mb-5">Login to manage employees, benefits and onboarding.</p>
            <Button className="w-full" onClick={onGoHR}>
              Go to HR Login
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function App() {
  const { pathname, navigate } = usePathRouter();

  // Legacy hash redirects (bookmarks / older docs)
  useEffect(() => {
    const hash = window.location.hash?.replace("#", "") || "";
    if (!hash) return;
    // Only auto-redirect if user is on the root page (common case when opening /#hr etc.)
    if (normalizePathname(window.location.pathname) !== "/") return;

    const map: Record<string, string> = {
      dashboard: "/employee/dashboard",
      orders: "/employee/orders",
      agent: "/employee/agent",
      hr: "/hr/login",
      crm: "/hr/login",
      links: "/",
      link: "/",
    };
    const dest = map[hash];
    if (dest) {
      window.location.hash = "";
      navigate(dest);
    }
  }, [navigate]);

  // Employee auth (separate from HR)
  const [employeeAuthed, setEmployeeAuthed] = useState(() => localStorage.getItem("employee_isAuthenticated") === "true");

  const employeeLogout = useCallback(() => {
    setEmployeeAuthed(false);
    localStorage.removeItem("employee_isAuthenticated");
    navigate("/employee/login");
  }, [navigate]);

  const employeeLogin = useCallback(() => {
    setEmployeeAuthed(true);
    localStorage.setItem("employee_isAuthenticated", "true");
    navigate("/employee/dashboard");
  }, [navigate]);

  const route = useMemo(() => {
    const p = normalizePathname(pathname);
    if (p === "/") return { portal: "landing" as const };

    if (p === "/employee") return { portal: "employee" as const, page: "dashboard" as EmployeePage };
    if (p.startsWith("/employee/")) return { portal: "employee" as const, page: p.replace("/employee/", "") as EmployeePage };

    if (p === "/hr") return { portal: "hr" as const, page: "overview" as HRPage };
    if (p.startsWith("/hr/")) return { portal: "hr" as const, page: p.replace("/hr/", "") as HRPage };

    return { portal: "unknown" as const };
  }, [pathname]);

  // Unknown path: send to landing
  useEffect(() => {
    if (route.portal === "unknown") navigate("/");
  }, [route.portal, navigate]);

  if (route.portal === "landing") {
    return <Landing onGoEmployee={() => navigate("/employee/login")} onGoHR={() => navigate("/hr/login")} />;
  }

  if (route.portal === "employee") {
    const page = route.page;
    if (!employeeAuthed && page !== "login") {
      navigate("/employee/login");
      return null;
    }
    if (page === "login") {
      return <Login onLogin={employeeLogin} onSwitchToHR={() => navigate("/hr/login")} />;
    }
    if (page === "orders") {
      return <Orders onLogout={employeeLogout} onNavigate={(p) => navigate(`/employee/${p}`)} />;
    }
    if (page === "agent") {
      return <Agent onLogout={employeeLogout} onNavigate={(p) => navigate(`/employee/${p}`)} />;
    }
    // default dashboard
    return <Dashboard onLogout={employeeLogout} onNavigate={(p) => navigate(`/employee/${p}`)} />;
  }

  if (route.portal === "hr") {
    const page = route.page;
    return (
      <HR
        page={page}
        onNavigate={(p) => navigate(`/hr/${p}`)}
        onLogout={() => navigate("/hr/login")}
        onSwitchToEmployeeLogin={() => navigate("/employee/login")}
      />
    );
  }

  return null;
}


