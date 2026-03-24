import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, CheckCircle2, KeyRound, Mail, Shield, Users } from "lucide-react";

export type HRLoginMode = "existing" | "new";

interface HRLoginProps {
  onLogin: (mode: HRLoginMode) => void;
  onSwitchToEmployee?: () => void;
}

export const HRLogin: React.FC<HRLoginProps> = ({ onLogin, onSwitchToEmployee }) => {
  const [mode, setMode] = useState<HRLoginMode>("existing");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const canLogin = useMemo(() => email.trim().length > 0 && password.trim().length > 0, [email, password]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:to-gray-800">
      <div className="flex min-h-screen">
        {/* Left Side - Illustration/Branding */}
        <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#301157] via-purple-800 to-indigo-800">
            <div className="absolute inset-0 bg-black/20" />

            {/* Geometric patterns */}
            <div className="absolute top-20 left-20 w-32 h-32 rounded-full border-2 border-white/30" />
            <div className="absolute top-44 right-28 w-24 h-24 rotate-45 border-2 border-white/20" />
            <div className="absolute bottom-32 left-32 w-40 h-40 rounded-full bg-white/10" />
            <div className="absolute bottom-20 right-20 w-28 h-28 rotate-12 border-2 border-white/25" />

            {/* Illustration */}
            <div className="absolute inset-0 flex items-center justify-center">
              <svg
                className="w-[520px] max-w-[90%] opacity-90"
                viewBox="0 0 900 600"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M120 480C210 370 300 340 380 360C430 374 470 410 520 420C610 438 700 370 780 300"
                  stroke="white"
                  strokeOpacity="0.35"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M140 500C220 410 295 390 360 400C420 410 470 460 540 470C640 486 720 430 800 360"
                  stroke="white"
                  strokeOpacity="0.22"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                {/* Buildings */}
                <rect x="200" y="240" width="140" height="260" rx="18" fill="white" fillOpacity="0.18" />
                <rect x="370" y="180" width="170" height="320" rx="18" fill="white" fillOpacity="0.22" />
                <rect x="560" y="260" width="140" height="240" rx="18" fill="white" fillOpacity="0.16" />

                {/* Windows */}
                {Array.from({ length: 24 }).map((_, i) => {
                  const col = i % 6;
                  const row = Math.floor(i / 6);
                  return (
                    <rect
                      key={`w1-${i}`}
                      x={224 + col * 20}
                      y={270 + row * 26}
                      width="10"
                      height="16"
                      rx="3"
                      fill="white"
                      fillOpacity="0.35"
                    />
                  );
                })}
                {Array.from({ length: 40 }).map((_, i) => {
                  const col = i % 8;
                  const row = Math.floor(i / 8);
                  return (
                    <rect
                      key={`w2-${i}`}
                      x={398 + col * 22}
                      y={210 + row * 26}
                      width="12"
                      height="16"
                      rx="3"
                      fill="white"
                      fillOpacity="0.35"
                    />
                  );
                })}
                {Array.from({ length: 18 }).map((_, i) => {
                  const col = i % 6;
                  const row = Math.floor(i / 6);
                  return (
                    <rect
                      key={`w3-${i}`}
                      x={584 + col * 20}
                      y={290 + row * 28}
                      width="10"
                      height="16"
                      rx="3"
                      fill="white"
                      fillOpacity="0.30"
                    />
                  );
                })}
                {/* Base */}
                <rect x="160" y="500" width="620" height="18" rx="9" fill="white" fillOpacity="0.20" />
              </svg>
            </div>

            {/* Content overlay */}
            <div className="relative z-10 flex flex-col justify-center h-full px-16 text-white">
              <div className="max-w-xl">
                <p className="text-xs font-semibold tracking-wider uppercase text-white/80 mb-3">Wipro Corporate Pro</p>
                <h1 className="text-5xl font-bold leading-tight mb-6">HR operations, simplified</h1>
                <p className="text-xl text-white/85 mb-8 leading-relaxed">
                  Manage employee benefits and financial adoption with a single, unified HR portal. New corporates can self-onboard
                  with guided setup and secure HRMS connection.
                </p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white/90">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-300 rounded-full" />
                    <span>Employee directory</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-300 rounded-full" />
                    <span>Benefits management</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-300 rounded-full" />
                    <span>Self-onboarding</span>
                  </div>
                </div>
                <div className="mt-10 inline-flex items-center gap-2 text-xs text-white/80">
                  <Shield className="w-4 h-4" />
                  Secure sign-in with protected access
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="flex w-full lg:w-1/2 xl:w-2/5">
          <div className="flex flex-col justify-center w-full px-8 sm:px-16 lg:px-16">
            <div className="w-full max-w-sm mx-auto">
              {/* Brand */}
              <div className="text-center mb-7">
                <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl mb-4 shadow-sm">
                  <Building2 className="w-7 h-7 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Sign in</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Choose HR type and continue.</p>
                {onSwitchToEmployee && (
                  <button
                    type="button"
                    onClick={onSwitchToEmployee}
                    className="mt-3 text-xs font-medium text-primary hover:text-primary/80"
                  >
                    Switch to employee login
                  </button>
                )}
              </div>

              {/* HR type */}
              <div className="mb-6">
                <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">
                  HR type
                </p>
                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() => setMode("existing")}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      mode === "existing"
                        ? "border-purple-500 bg-purple-50/70 dark:bg-purple-900/20 shadow-sm"
                        : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center">
                          <Users className="w-4 h-4 text-purple-700 dark:text-purple-200" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">Existing corporate HR</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                            Access Overview, Employees, Benefits.
                          </p>
                        </div>
                      </div>
                      {mode === "existing" && <CheckCircle2 className="w-5 h-5 text-purple-600 flex-shrink-0" />}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("new")}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      mode === "new"
                        ? "border-purple-500 bg-purple-50/70 dark:bg-purple-900/20 shadow-sm"
                        : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center">
                          <Building2 className="w-4 h-4 text-purple-700 dark:text-purple-200" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">New corporate HR</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                            Self-onboard first, then unlock tabs.
                          </p>
                        </div>
                      </div>
                      {mode === "new" && <CheckCircle2 className="w-5 h-5 text-purple-600 flex-shrink-0" />}
                    </div>
                  </button>
                </div>
              </div>

              {/* Credentials */}
              <div className="space-y-4">
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white mb-1.5">
                    <Mail className="w-4 h-4 text-gray-500" />
                    Work email
                  </label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="hr@company.com" />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white mb-1.5">
                    <KeyRound className="w-4 h-4 text-gray-500" />
                    Password
                  </label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                  />
                </div>
                <Button className="w-full" disabled={!canLogin} onClick={() => onLogin(mode)}>
                  Continue
                </Button>
                <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                  By continuing, you agree to our Terms of Service and Privacy Policy.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

