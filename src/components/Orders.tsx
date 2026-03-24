import React, { useEffect, useMemo, useState } from "react";
import { AppLayout } from "./AppLayout";
import { PageTransition } from "./PageTransition";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  NPS_PROVIDER_CONFIG_KEY,
  SALARY_ACCOUNT_PROFILE_KEY,
  SALARY_PROVIDER_CONFIG_KEY,
  defaultNpsProviderConfig,
  defaultSalaryProviderConfig,
  getEnabledProviders,
  getProviderById,
  npsProviderCatalog,
  readProviderConfig,
  readStoredValue,
  salaryProviderCatalog,
} from "@/lib/provider-config";

interface OrdersProps {
  onLogout: () => void;
  onNavigate?: (page: "dashboard" | "orders" | "agent") => void;
}

type NPSPolicy = {
  minEmployeeContribution: number;
  maxEmployeeContribution: number;
  employerContributionRate: number;
  employerContributionCapMonthly: number;
};

type NPSProfile = {
  invitationStatus: "Invited" | "Accepted";
  enrollmentStatus: "Active" | "Action required";
  ekycStatus: "Completed" | "Pending";
  profileVerificationStatus: "Completed" | "Pending";
  pranSource: "New PRAN generated" | "Existing PRAN linked";
  pran: string;
  selectedProviderId: string;
  providerName: string;
  nominee: {
    name: string;
    relation: string;
    share: string;
  };
  recommendedContribution: number;
  contributionAmount: number;
  employerContributionAmount: number;
  employerLimit: number;
  currentBalance: number;
  goalTarget: number;
  monthlyGoal: number;
  retirementCorpusProjection: number;
  lastContributionDate: string;
  savingsGoalName: string;
  transactions: Array<{
    id: string;
    date: string;
    type: string;
    amount: number;
    status: string;
  }>;
};

type SalaryAccountProfile = {
  providerId: string;
  providerName: string;
  accountNumber: string;
  ifsc: string;
  branch: string;
  upiId: string;
  status: "Active";
  activatedDate: string;
};

const NPS_PROFILE_KEY = "sb_nps_profile_v1";
const NPS_POLICY_KEY = "sb_nps_hr_policy_v1";

const formatCurrency = (amount: number) =>
  amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const defaultNpsPolicy: NPSPolicy = {
  minEmployeeContribution: 1000,
  maxEmployeeContribution: 12000,
  employerContributionRate: 4,
  employerContributionCapMonthly: 6000,
};

const buildDefaultNpsProfile = (policy: NPSPolicy): NPSProfile => {
  const providerConfig = readProviderConfig(NPS_PROVIDER_CONFIG_KEY, npsProviderCatalog, defaultNpsProviderConfig);
  const provider =
    getProviderById(getEnabledProviders(npsProviderCatalog, providerConfig), providerConfig.defaultId) || npsProviderCatalog[0];
  const annualSalary = 1450000;
  const age = 34;
  const recommendedContribution = Math.min(
    policy.maxEmployeeContribution,
    Math.max(policy.minEmployeeContribution, Math.round(((annualSalary * (age < 40 ? 0.06 : 0.08)) / 12) / 500) * 500),
  );
  const employerContributionAmount = Math.min(
    policy.employerContributionCapMonthly,
    Math.round((annualSalary * (policy.employerContributionRate / 100)) / 12 / 100) * 100,
  );

  return {
    invitationStatus: "Accepted",
    enrollmentStatus: "Active",
    ekycStatus: "Completed",
    profileVerificationStatus: "Completed",
    pranSource: "New PRAN generated",
    pran: "PRAN 1102 XXXX 7841",
    selectedProviderId: provider.id,
    providerName: provider.name,
    nominee: {
      name: "Riya Mehta",
      relation: "Spouse",
      share: "100%",
    },
    recommendedContribution,
    contributionAmount: recommendedContribution,
    employerContributionAmount,
    employerLimit: policy.maxEmployeeContribution,
    currentBalance: 624000,
    goalTarget: 2500000,
    monthlyGoal: 10000,
    retirementCorpusProjection: 3820000,
    lastContributionDate: "28 Feb 2026",
    savingsGoalName: "Retirement corpus",
    transactions: [
      { id: "txn-1", date: "28 Feb 2026", type: "Employee payroll contribution", amount: recommendedContribution, status: "Credited" },
      { id: "txn-2", date: "28 Feb 2026", type: "Employer contribution", amount: employerContributionAmount, status: "Credited" },
      { id: "txn-3", date: "31 Jan 2026", type: "Employee payroll contribution", amount: recommendedContribution, status: "Credited" },
      { id: "txn-4", date: "31 Jan 2026", type: "Employer contribution", amount: employerContributionAmount, status: "Credited" },
    ],
  };
};

const buildDefaultSalaryProfile = (): SalaryAccountProfile => {
  const providerConfig = readProviderConfig(SALARY_PROVIDER_CONFIG_KEY, salaryProviderCatalog, defaultSalaryProviderConfig);
  const provider =
    getProviderById(getEnabledProviders(salaryProviderCatalog, providerConfig), providerConfig.defaultId) || salaryProviderCatalog[0];

  return {
    providerId: provider.id,
    providerName: provider.name,
    accountNumber: "50100XXXXXXX",
    ifsc: provider.ifsc,
    branch: provider.branch,
    upiId: `aarav.mehta@${provider.upiHandle}`,
    status: "Active",
    activatedDate: "12 Aug 2024",
  };
};

export const Orders: React.FC<OrdersProps> = ({ onLogout, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<"active" | "applications">("active");
  const [npsPolicy] = useState<NPSPolicy>(() => readStoredValue(NPS_POLICY_KEY, defaultNpsPolicy));
  const [salaryProfile, setSalaryProfile] = useState<SalaryAccountProfile>(() =>
    readStoredValue(SALARY_ACCOUNT_PROFILE_KEY, buildDefaultSalaryProfile()),
  );
  const [npsProfile, setNpsProfile] = useState<NPSProfile>(() =>
    readStoredValue(NPS_PROFILE_KEY, buildDefaultNpsProfile(readStoredValue(NPS_POLICY_KEY, defaultNpsPolicy))),
  );

  useEffect(() => {
    localStorage.setItem(SALARY_ACCOUNT_PROFILE_KEY, JSON.stringify(salaryProfile));
  }, [salaryProfile]);

  useEffect(() => {
    localStorage.setItem(NPS_PROFILE_KEY, JSON.stringify(npsProfile));
  }, [npsProfile]);

  const contributionOptions = useMemo(() => {
    const baseOptions = [
      npsPolicy.minEmployeeContribution,
      npsProfile.recommendedContribution,
      Math.min(npsPolicy.maxEmployeeContribution, npsProfile.recommendedContribution + 2000),
    ];
    return Array.from(new Set(baseOptions)).sort((a, b) => a - b);
  }, [npsPolicy, npsProfile.recommendedContribution]);

  const updateContribution = (amount: number) => {
    const nextAmount = Math.min(npsPolicy.maxEmployeeContribution, Math.max(npsPolicy.minEmployeeContribution, amount));
    setNpsProfile((prev) => ({
      ...prev,
      contributionAmount: nextAmount,
      employerContributionAmount: Math.min(
        npsPolicy.employerContributionCapMonthly,
        Math.round((nextAmount * npsPolicy.employerContributionRate) / 100 / 100) * 100,
      ),
      monthlyGoal:
        nextAmount +
        Math.min(
          npsPolicy.employerContributionCapMonthly,
          Math.round((nextAmount * npsPolicy.employerContributionRate) / 100 / 100) * 100,
        ),
    }));
  };

  const goalProgress = Math.min(100, Math.round((npsProfile.currentBalance / npsProfile.goalTarget) * 100));

  const activeProducts = [
    {
      id: 1,
      type: "Salary Account",
      name: `${salaryProfile.providerName} Salary Account`,
      icon: "🏦",
      activatedDate: salaryProfile.activatedDate,
      details: [
        { label: "Provider", value: salaryProfile.providerName },
        { label: "Account Number", value: salaryProfile.accountNumber },
        { label: "IFSC", value: salaryProfile.ifsc },
        { label: "UPI", value: salaryProfile.upiId },
      ],
      actions: ["View Details", "Download Welcome Kit", "Update Nominee"],
    },
    {
      id: 2,
      type: "Insurance",
      name: "Group Health Insurance",
      icon: "🛡️",
      activatedDate: "28 Sep 2024",
      details: [
        { label: "Policy Number", value: "HLT2024092801" },
        { label: "Coverage", value: "₹5,00,000" },
        { label: "Valid Until", value: "28 Sep 2025" },
        { label: "Members", value: "Self + Spouse" },
      ],
      actions: ["Download Policy", "Add Dependents", "Claim Status"],
    },
    {
      id: 3,
      type: "Insurance",
      name: "Top-up Health Insurance",
      icon: "🛡️",
      activatedDate: "03 Oct 2024",
      details: [
        { label: "Policy Number", value: "TOP2024100307" },
        { label: "Top-up Cover", value: "₹20,00,000" },
        { label: "Deductible", value: "₹5,00,000" },
        { label: "Members", value: "Self + Spouse" },
      ],
      actions: ["Download Policy", "View Cashless Network", "Update Nominee"],
    },
    {
      id: 4,
      type: "Mutual Funds",
      name: "Monthly SIP (Index + Flexi Cap)",
      icon: "📈",
      activatedDate: "01 Oct 2024",
      details: [
        { label: "SIP Amount", value: "₹7,500/month" },
        { label: "Start Date", value: "01 Oct 2024" },
        { label: "Mandate", value: "Salary account auto-debit" },
        { label: "Status", value: "Active" },
      ],
      actions: ["View Portfolio", "Modify SIP", "Pause SIP"],
    },
    {
      id: 5,
      type: "NPS",
      name: "NPS Tier I",
      icon: "🧾",
      activatedDate: "15 Sep 2024",
      details: [
        { label: "Provider", value: npsProfile.providerName },
        { label: "PRAN", value: npsProfile.pran },
        { label: "Contribution", value: `${formatCurrency(npsProfile.contributionAmount)}/month` },
        { label: "Mode", value: "Payroll" },
        { label: "Status", value: npsProfile.enrollmentStatus },
      ],
      actions: ["View Statement", "Adjust Contribution", "Update Nominee"],
    },
  ];

  const applications = [
    {
      id: 1,
      type: "Salary Account",
      name: `${salaryProfile.providerName} Salary Account Conversion Request`,
      icon: "🏦",
      appliedDate: "15 Sep 2024",
      status: "Under Review",
      statusColor: "bg-yellow-100 text-yellow-700",
      progress: 60,
      timeline: [
        { step: "Application Submitted", completed: true, date: "15 Sep" },
        { step: "HR Verification", completed: true, date: "16 Sep" },
        { step: "Bank Activation", completed: false, date: "In Progress" },
        { step: "Completed", completed: false, date: "Pending" },
      ],
      nextAction: "Confirm your nominee details",
    },
    {
      id: 2,
      type: "Insurance",
      name: "Top-up Insurance Purchase",
      icon: "🛡️",
      appliedDate: "02 Oct 2024",
      status: "Approved",
      statusColor: "bg-green-100 text-green-700",
      progress: 100,
      timeline: [
        { step: "Application Submitted", completed: true, date: "02 Oct" },
        { step: "Eligibility Check", completed: true, date: "02 Oct" },
        { step: "Mandate Setup", completed: true, date: "03 Oct" },
        { step: "Policy Issued", completed: true, date: "03 Oct" },
      ],
      nextAction: "Download policy document",
    },
    {
      id: 3,
      type: "Mutual Funds",
      name: "SIP Setup Request",
      icon: "📈",
      appliedDate: "05 Sep 2024",
      status: "Under Review",
      statusColor: "bg-yellow-100 text-yellow-700",
      progress: 70,
      timeline: [
        { step: "Application Submitted", completed: true, date: "05 Sep" },
        { step: "Mandate Setup", completed: true, date: "06 Sep" },
        { step: "Fund Selection", completed: false, date: "In Progress" },
        { step: "SIP Activated", completed: false, date: "Pending" },
      ],
      nextAction: "Choose your preferred risk profile",
    },
  ];

  return (
    <AppLayout portal="employee" onLogout={onLogout} currentPage="orders" onNavigate={onNavigate}>
      <PageTransition pageKey="orders">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">My Orders</h1>
            <p className="text-gray-600 dark:text-gray-400">Track your active products, applications, and your NPS retirement progress.</p>
          </div>

          <div className="flex space-x-1 mb-8 border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setActiveTab("active")}
              className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
                activeTab === "active"
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              Active Products ({activeProducts.length})
            </button>
            <button
              onClick={() => setActiveTab("applications")}
              className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
                activeTab === "applications"
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              Applications ({applications.length})
            </button>
          </div>

          {activeTab === "active" && (
            <div className="space-y-6">
              <Card className="p-6 border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-red-50">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2 mb-3">
                      <Badge className="bg-orange-100 text-orange-700 border-orange-200">{npsProfile.invitationStatus}</Badge>
                      <Badge className="bg-green-100 text-green-700 border-green-200">{npsProfile.enrollmentStatus}</Badge>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900">NPS Program Workspace</h2>
                    <p className="text-sm text-gray-600 mt-2">
                      You have accepted the employer invite, completed e-KYC and profile verification, and your
                      retirement account is now active with payroll contributions through {npsProfile.providerName}.
                    </p>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-5">
                      <div className="rounded-xl bg-white p-4 border border-orange-100">
                        <p className="text-xs text-gray-500 mb-1">NPS provider</p>
                        <p className="text-sm font-semibold text-gray-900">{npsProfile.providerName}</p>
                      </div>
                      <div className="rounded-xl bg-white p-4 border border-orange-100">
                        <p className="text-xs text-gray-500 mb-1">e-KYC and profile</p>
                        <p className="text-sm font-semibold text-gray-900">{npsProfile.ekycStatus} / {npsProfile.profileVerificationStatus}</p>
                      </div>
                      <div className="rounded-xl bg-white p-4 border border-orange-100">
                        <p className="text-xs text-gray-500 mb-1">PRAN status</p>
                        <p className="text-sm font-semibold text-gray-900">{npsProfile.pranSource}</p>
                        <p className="text-xs text-gray-500 mt-1">{npsProfile.pran}</p>
                      </div>
                      <div className="rounded-xl bg-white p-4 border border-orange-100">
                        <p className="text-xs text-gray-500 mb-1">Nominee</p>
                        <p className="text-sm font-semibold text-gray-900">{npsProfile.nominee.name}</p>
                        <p className="text-xs text-gray-500 mt-1">{npsProfile.nominee.relation} • {npsProfile.nominee.share}</p>
                      </div>
                    </div>
                  </div>

                  <div className="lg:w-[360px] rounded-2xl bg-gray-950 text-white p-5 shadow-lg">
                    <p className="text-xs uppercase tracking-[0.16em] text-white/60">Retirement goal tracker</p>
                    <p className="text-3xl font-bold mt-2">{formatCurrency(npsProfile.currentBalance)}</p>
                    <p className="text-sm text-white/70 mt-1">{goalProgress}% of your {npsProfile.savingsGoalName.toLowerCase()} target</p>
                    <div className="w-full h-2 rounded-full bg-white/10 mt-4 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-orange-400 to-red-400" style={{ width: `${goalProgress}%` }} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
                      <div className="rounded-xl bg-white/5 p-3">
                        <p className="text-white/60 text-xs">Goal target</p>
                        <p className="font-semibold mt-1">{formatCurrency(npsProfile.goalTarget)}</p>
                      </div>
                      <div className="rounded-xl bg-white/5 p-3">
                        <p className="text-white/60 text-xs">Projected corpus</p>
                        <p className="font-semibold mt-1">{formatCurrency(npsProfile.retirementCorpusProjection)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-4 mt-6">
                  <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <p className="text-xs text-gray-500">Recommended contribution</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">{formatCurrency(npsProfile.recommendedContribution)}/month</p>
                    <p className="text-xs text-gray-500 mt-2">Based on your salary, age, and current employer policy.</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <p className="text-xs text-gray-500">Current payroll contribution</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">{formatCurrency(npsProfile.contributionAmount)}/month</p>
                    <p className="text-xs text-gray-500 mt-2">Employer limit: up to {formatCurrency(npsProfile.employerLimit)}/month.</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <p className="text-xs text-gray-500">Employer contribution</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">{formatCurrency(npsProfile.employerContributionAmount)}/month</p>
                    <p className="text-xs text-gray-500 mt-2">Last credited on {npsProfile.lastContributionDate}.</p>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-semibold text-gray-900 mb-3">Choose or modify monthly contribution</p>
                  <div className="flex flex-wrap gap-2">
                    {contributionOptions.map((amount) => (
                      <Button
                        key={amount}
                        size="sm"
                        variant={npsProfile.contributionAmount === amount ? "default" : "outline"}
                        onClick={() => updateContribution(amount)}
                      >
                        {formatCurrency(amount)}
                      </Button>
                    ))}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateContribution(npsProfile.recommendedContribution)}
                    >
                      Use recommendation
                    </Button>
                  </div>
                </div>

                <div className="grid lg:grid-cols-2 gap-4 mt-6">
                  <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-gray-900">Recent NPS transactions</h3>
                      <Badge variant="secondary">Payroll synced</Badge>
                    </div>
                    <div className="space-y-3">
                      {npsProfile.transactions.map((txn) => (
                        <div key={txn.id} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-3">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{txn.type}</p>
                            <p className="text-xs text-gray-500">{txn.date}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900">{formatCurrency(txn.amount)}</p>
                            <p className="text-xs text-green-600">{txn.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">What is covered in your NPS setup</h3>
                    <div className="space-y-3 text-sm text-gray-700">
                      <div className="flex items-start justify-between gap-3">
                        <span>Invitation and enrollment</span>
                        <Badge className="bg-green-100 text-green-700">Done</Badge>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span>e-KYC and profile verification</span>
                        <Badge className="bg-green-100 text-green-700">Done</Badge>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span>PRAN setup</span>
                        <Badge className="bg-blue-100 text-blue-700">{npsProfile.pranSource}</Badge>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span>Nominee details</span>
                        <Badge className="bg-green-100 text-green-700">Added</Badge>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span>Balance and savings goal tracking</span>
                        <Badge className="bg-green-100 text-green-700">Live</Badge>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              {activeProducts.map((product) => (
                <Card key={product.id} className="p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-start space-x-4">
                      <div className="text-5xl">{product.icon}</div>
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white">{product.name}</h3>
                          <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30">
                            Active
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{product.type}</p>
                        <p className="text-xs text-gray-500 mt-1">Activated on {product.activatedDate}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    {product.details.map((detail, idx) => (
                      <div key={idx} className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{detail.label}</p>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{detail.value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {product.actions.map((action, idx) => (
                      <Button key={idx} variant={idx === 0 ? "default" : "outline"} size="sm">
                        {action}
                      </Button>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {activeTab === "applications" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {applications.map((app) => (
                <Card key={app.id} className="p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start space-x-3">
                      <div className="text-3xl">{app.icon}</div>
                      <div>
                        <div className="flex items-center space-x-2 mb-0.5">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white">{app.name}</h3>
                          <Badge className={`px-2 py-0.5 text-xs ${app.statusColor}`}>{app.status}</Badge>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{app.type}</p>
                        <p className="text-xs text-gray-500 mt-0.5">Applied on {app.appliedDate}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-gray-600 dark:text-gray-400">Application Progress</span>
                      <span className="font-semibold text-gray-900 dark:text-white">{app.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          app.status === "Approved" ? "bg-green-500" : app.status === "Rejected" ? "bg-red-500" : "bg-blue-500"
                        }`}
                        style={{ width: `${app.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-gray-900 dark:text-white mb-2">Application Timeline</h4>
                    <div className="space-y-2">
                      {app.timeline.map((step, idx) => (
                        <div key={idx} className="flex items-start space-x-2.5">
                          <div
                            className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
                              step.completed ? "bg-green-500" : "bg-gray-300 dark:bg-gray-600"
                            }`}
                          >
                            {step.completed && (
                              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className={`text-xs ${step.completed ? "text-gray-900 dark:text-white font-medium" : "text-gray-500"}`}>{step.step}</p>
                            <p className="text-xs text-gray-500">{step.date}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {app.nextAction && (
                    <div
                      className={`rounded-lg p-3 ${
                        app.status === "Rejected"
                          ? "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"
                          : app.status === "Approved"
                            ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800"
                            : "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800"
                      }`}
                    >
                      <p className="text-xs font-semibold mb-1">
                        {app.status === "Rejected" ? "Rejection reason:" : app.status === "Approved" ? "Next steps:" : "Action required:"}
                      </p>
                      <p className="text-xs text-gray-700 dark:text-gray-300">{app.nextAction}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 mt-3">
                    {app.status === "Under Review" && (
                      <>
                        <Button size="sm">Upload Documents</Button>
                        <Button variant="outline" size="sm">Track Status</Button>
                      </>
                    )}
                    {app.status === "Approved" && (
                      <>
                        <Button size="sm">Complete Application</Button>
                        <Button variant="outline" size="sm">Download Approval</Button>
                      </>
                    )}
                    {app.status === "Rejected" && (
                      <>
                        <Button variant="outline" size="sm">View Details</Button>
                        <Button variant="outline" size="sm">Reapply</Button>
                      </>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </PageTransition>
    </AppLayout>
  );
};