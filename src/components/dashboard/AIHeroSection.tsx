import React from "react";
import { Building2, LineChart, Shield, Wallet, Zap } from "lucide-react";

interface AIHeroSectionProps {
  userName: string;
  onOpenChat: () => void;
  onNavigate?: (page: 'dashboard' | 'orders' | 'agent') => void;
}

export const AIHeroSection: React.FC<AIHeroSectionProps> = ({ userName, onOpenChat, onNavigate }) => {
  const quickActions = [
    { 
      icon: Building2, 
      label: 'Open Salary Account', 
      description: 'Corporate onboarding in minutes',
      gradient: 'from-blue-500 to-indigo-600',
      navigateToAgent: true,
      autostartKey: 'bank-account'
    },
    { 
      icon: LineChart, 
      label: 'Start Mutual Fund SIP', 
      description: 'Curated funds for your goal',
      gradient: 'from-purple-500 to-pink-500',
      navigateToAgent: true,
      autostartKey: 'mutual-funds'
    },
    { 
      icon: Wallet, 
      label: 'Enroll in NPS', 
      description: 'Retirement + tax benefits',
      gradient: 'from-orange-500 to-red-500',
      navigateToAgent: true,
      autostartKey: 'nps'
    },
    { 
      icon: Shield, 
      label: 'Insurance', 
      description: 'Life + health coverage review',
      gradient: 'from-green-500 to-emerald-600',
      navigateToAgent: true,
      autostartKey: 'insurance'
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-950 via-gray-950 to-indigo-950 border border-white/10 p-8 shadow-xl">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-8 left-10 w-40 h-40 rounded-full border border-white/10"></div>
        <div className="absolute bottom-8 right-10 w-28 h-28 rotate-12 border border-white/10"></div>
        <div className="absolute top-1/2 right-1/4 w-20 h-20 rounded-full bg-white/5"></div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-transparent to-cyan-500/10" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <h2 className="text-4xl font-bold mb-3 text-white">
              Hello, {userName.split(' ')[0]}!
            </h2>
            <p className="text-lg text-white/80 max-w-2xl">
              Set up your salary account, start investing with mutual funds, enroll in NPS, and review insurance coverage — all in one place with FinAgent.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {quickActions.map((action, idx) => {
            const IconComponent = action.icon;
            return (
              <button
                key={idx}
                onClick={() => {
                  if (action.navigateToAgent) {
                    if (action.autostartKey) {
                      localStorage.setItem('sb_finagent_autostart', action.autostartKey);
                    }
                    onNavigate?.('agent');
                    return;
                  }
                  onOpenChat();
                }}
                className={`group relative border rounded-xl p-4 text-left transition-all hover:scale-105 shadow-sm hover:shadow-md backdrop-blur ${
                  idx === 0
                    ? 'bg-gradient-to-br from-blue-500/25 via-white/10 to-indigo-500/20 hover:from-blue-500/30 hover:to-indigo-500/25 border-white/20 ring-1 ring-blue-400/30 shadow-[0_0_0_1px_rgba(99,102,241,0.22)]'
                    : 'bg-white/10 hover:bg-white/15 border-white/10'
                }`}
              >
                {idx === 0 && (
                  <div className="absolute -top-2 -right-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    <span>5 mins</span>
                  </div>
                )}
                <div className="mb-2">
                  <IconComponent className="w-8 h-8 text-white" />
                </div>
                <div className="mb-1 min-w-0">
                  <div className="text-sm font-semibold text-white truncate whitespace-nowrap min-w-0">{action.label}</div>
                </div>
                <div className="text-xs text-white/70">{action.description}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
