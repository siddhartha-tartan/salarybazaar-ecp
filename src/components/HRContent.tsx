import React, { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PageTransition } from "./PageTransition";
import {
  NPS_PROVIDER_CONFIG_KEY,
  SALARY_PROVIDER_CONFIG_KEY,
  defaultNpsProviderConfig,
  defaultSalaryProviderConfig,
  npsProviderCatalog,
  readProviderConfig,
  readStoredValue,
  salaryProviderCatalog,
} from "@/lib/provider-config";
import {
  TrendingUp,
  Users,
  CreditCard,
  Building2,
  BarChart3,
  RefreshCw,
  Bell,
  CheckCircle2,
  Wallet,
  Shield,
  Landmark,
} from "lucide-react";

interface HRContentProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

interface DataPoint {
  id: string;
  label: string;
  description: string;
  category: 'basic' | 'financial' | 'performance';
  required: boolean;
  enabled: boolean;
}

type NpsPolicy = {
  minEmployeeContribution: number;
  maxEmployeeContribution: number;
  employerContributionRate: number;
  employerContributionCapMonthly: number;
  employerContributionMode: 'match' | 'fixed';
  deductionDay: string;
};

type NpsChallanBatch = {
  id: string;
  month: string;
  employees: number;
  amount: number;
  status: 'Draft' | 'Generated' | 'Uploaded' | 'Reconciled';
  dueDate: string;
};

const NPS_POLICY_KEY = 'sb_nps_hr_policy_v1';

const defaultNpsPolicy: NpsPolicy = {
  minEmployeeContribution: 1000,
  maxEmployeeContribution: 12000,
  employerContributionRate: 4,
  employerContributionCapMonthly: 6000,
  employerContributionMode: 'match',
  deductionDay: '28',
};

const formatCurrency = (amount: number) =>
  amount.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

const computeRecommendedContribution = (salary: number, age: number, policy: NpsPolicy) => {
  const allocationRate = age < 35 ? 0.06 : age < 45 ? 0.08 : 0.1;
  return Math.min(
    policy.maxEmployeeContribution,
    Math.max(policy.minEmployeeContribution, Math.round(((salary * allocationRate) / 12) / 500) * 500),
  );
};

export const HRContent: React.FC<HRContentProps> = ({ activeTab, onTabChange }) => {
  const [showSetup, setShowSetup] = useState(false);
  const [syncStep, setSyncStep] = useState<'provider' | 'credentials' | 'datapoints' | 'connecting' | 'success'>('provider');
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [credentials, setCredentials] = useState({ apiKey: '', domain: '' });
  // Existing HR should never be blocked by an "HRMS not connected" empty state.
  // We still keep the setup flow available optionally via `showSetup`.
  const [isSetupComplete, setIsSetupComplete] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [showEmployeeDetail, setShowEmployeeDetail] = useState(false);
  const [isSyncingEmployees, setIsSyncingEmployees] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => new Date().toLocaleString('en-IN'));
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [scoreFilter, setScoreFilter] = useState<string>('all');
  const [dataPoints, setDataPoints] = useState<DataPoint[]>([
    { id: 'name', label: 'Employee Name', description: 'Full name of the employee', category: 'basic', required: true, enabled: true },
    { id: 'email', label: 'Email Address', description: 'Work email address', category: 'basic', required: true, enabled: true },
    { id: 'empId', label: 'Employee ID', description: 'Unique employee identifier', category: 'basic', required: true, enabled: true },
    { id: 'department', label: 'Department', description: 'Employee department/team', category: 'basic', required: true, enabled: true },
    { id: 'salary', label: 'Salary Information', description: 'Current compensation details', category: 'financial', required: false, enabled: true },
    { id: 'tenure', label: 'Tenure', description: 'Years of service', category: 'basic', required: false, enabled: true },
    { id: 'performance', label: 'Performance Rating', description: 'Latest performance score', category: 'performance', required: false, enabled: false },
    { id: 'bonus', label: 'Bonus/Incentive', description: 'Variable pay information', category: 'financial', required: false, enabled: false },
  ]);

  // Ensure switching back to Employees tab shows the list, not the detail page
  useEffect(() => {
    if (activeTab === 'employees') {
      setShowEmployeeDetail(false);
      setSelectedEmployee(null);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'nps') {
      setBenefitsSection('retirement');
    }
  }, [activeTab]);

  // Mock HR data - only shown when setup is complete
  const stats = {
    totalEmployees: 1247,
    activeProducts: 3891,
    avgFinScore: 76,
    monthlyDisbursals: '₹2.3Cr',
    adoptionRate: 68,
    monthlyGrowth: 12,
    activeEnrollments: 562,
    totalAUM: '₹45.8Cr'
  };

  // Generate 1247 employees with realistic data including all details
  const generateEmployees = () => {
    const baseNames = [
      'Aarav Mehta', 'Priya Mehta', 'Amit Kumar', 'Sneha Patel', 'Vikram Singh',
      'Anita Desai', 'Rohan Gupta', 'Kavya Reddy', 'Arjun Nair', 'Divya Iyer',
      'Sanjay Malhotra', 'Neha Kapoor', 'Aditya Chopra', 'Pooja Verma', 'Karan Joshi',
      'Simran Kaur', 'Ravi Prasad', 'Anjali Bhatt', 'Nikhil Agarwal', 'Swati Menon',
      'Harsh Patel', 'Megha Deshmukh', 'Varun Sinha', 'Ritika Saxena', 'Gaurav Rao',
      'Tanya Shah', 'Akash Pillai', 'Isha Thakur', 'Manish Kulkarni', 'Shruti Bose',
      'Arun Reddy', 'Preeti Singh', 'Kiran Kumar', 'Lakshmi Nair', 'Rajesh Patel'
    ];
    
    const departments = ['Engineering', 'Marketing', 'Sales', 'Operations', 'HR', 'Finance', 'Product', 'Design', 'Customer Success', 'IT', 'Legal', 'Administration'];
    const locations = ['Mumbai', 'Bangalore', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'];
    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
    const employees = [];
    
    for (let i = 0; i < 1247; i++) {
      const baseName = baseNames[i % baseNames.length];
      const name = i >= baseNames.length ? `${baseName.split(' ')[0]} ${baseName.split(' ')[1]} ${Math.floor(i / baseNames.length) + 1}` : baseName;
      const empId = `EMP${(12345 + i).toString().padStart(5, '0')}`;
      const department = departments[i % departments.length];
      const salary = Math.floor(Math.random() * 700000) + 400000; // 4L to 11L
      const tenure = Math.round((Math.random() * 9 + 0.5) * 10) / 10; // 0.5 to 9.5 years
      const age = 22 + (i % 25);
      const score = Math.floor(Math.random() * 40) + 55; // 55 to 95
      const products = Math.floor(Math.random() * 5) + 1; // 1 to 5 products
      const joiningDate = new Date(2015 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1);
      const recommendedContribution = computeRecommendedContribution(salary, age, defaultNpsPolicy);
      const employerContributionAmount = Math.min(
        defaultNpsPolicy.employerContributionCapMonthly,
        Math.round((salary * (defaultNpsPolicy.employerContributionRate / 100)) / 12 / 100) * 100,
      );
      const npsStateIndex = i % 6;
      const npsEnrollmentStatus =
        npsStateIndex === 0 ? 'Not invited' :
        npsStateIndex === 1 ? 'Invitation sent' :
        npsStateIndex === 2 ? 'e-KYC pending' :
        npsStateIndex === 3 ? 'PRAN linking' :
        npsStateIndex === 4 ? 'Payroll pending' :
        'Enrolled';
      const npsLifecycleEvent =
        i % 17 === 0 ? 'New joiner' :
        i % 23 === 0 ? 'Exit in progress' :
        i % 11 === 0 ? 'PRAN linking' :
        'Steady state';
      const npsContributionAmount = npsEnrollmentStatus === 'Enrolled' || npsEnrollmentStatus === 'Payroll pending'
        ? recommendedContribution
        : 0;
      const npsBalance = npsEnrollmentStatus === 'Enrolled'
        ? 160000 + (i % 9) * 85000
        : 0;
      
      const activeProductsList = [
        products >= 1 ? 'Group Health Insurance' : null,
        products >= 2 ? 'Mutual Fund SIP' : null,
        products >= 3 ? 'NPS Tier I' : null,
        products >= 4 ? 'Term Life Insurance' : null,
        products >= 5 ? 'Salary Account' : null,
      ].filter(Boolean);
      
      employees.push({
        id: empId,
        name,
        department,
        salary,
        tenure,
        age,
        score,
        products,
        status: 'active',
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@novatech.co.in`,
        phone: `+91 ${Math.floor(Math.random() * 9000000000 + 1000000000)}`,
        joiningDate: joiningDate.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }),
        reportingManager: baseNames[Math.floor(Math.random() * baseNames.length)],
        location: locations[Math.floor(Math.random() * locations.length)],
        emergencyContact: `+91 ${Math.floor(Math.random() * 9000000000 + 1000000000)}`,
        bloodGroup: bloodGroups[Math.floor(Math.random() * bloodGroups.length)],
        activeProducts: activeProductsList,
        totalDisbursed: `₹${(Math.random() * 15 + 2).toFixed(1)}L`,
        lastLogin: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN'),
        nps: {
          invitationStatus: npsEnrollmentStatus === 'Not invited' ? 'Not invited' : npsEnrollmentStatus === 'Invitation sent' ? 'Sent' : 'Accepted',
          enrollmentStatus: npsEnrollmentStatus,
          ekycStatus: npsEnrollmentStatus === 'e-KYC pending' ? 'Pending' : npsEnrollmentStatus === 'Not invited' || npsEnrollmentStatus === 'Invitation sent' ? 'Not started' : 'Completed',
          pranStatus: npsEnrollmentStatus === 'PRAN linking' ? 'Existing PRAN under validation' : npsEnrollmentStatus === 'Enrolled' || npsEnrollmentStatus === 'Payroll pending' ? 'Active PRAN' : 'Pending',
          pran: npsEnrollmentStatus === 'Enrolled' || npsEnrollmentStatus === 'Payroll pending' ? `PRAN 1102 XXXX ${(7800 + (i % 150)).toString().padStart(4, '0')}` : 'Not generated',
          nomineeStatus: npsEnrollmentStatus === 'Enrolled' ? 'Added' : npsEnrollmentStatus === 'Payroll pending' ? 'Pending review' : 'Pending',
          recommendedContribution,
          contributionAmount: npsContributionAmount,
          employerContributionAmount,
          payrollStatus: npsEnrollmentStatus === 'Payroll pending' ? 'Pending with payroll' : npsEnrollmentStatus === 'Enrolled' ? 'Active' : 'Not started',
          lastContributionStatus: npsEnrollmentStatus === 'Enrolled' ? 'Credited on time' : npsEnrollmentStatus === 'Payroll pending' ? 'Awaiting first payroll' : 'No contribution yet',
          balance: npsBalance,
          annualContribution: npsContributionAmount * 12,
          lifecycleEvent: npsLifecycleEvent,
        }
      });
    }
    
    return employees;
  };

  const [employees, setEmployees] = useState<any[]>(() => generateEmployees());
  const [npsPolicy, setNpsPolicy] = useState<NpsPolicy>(() => readStoredValue(NPS_POLICY_KEY, defaultNpsPolicy));
  const [salaryProviderConfig, setSalaryProviderConfig] = useState(() =>
    readProviderConfig(SALARY_PROVIDER_CONFIG_KEY, salaryProviderCatalog, defaultSalaryProviderConfig),
  );
  const [npsProviderConfig, setNpsProviderConfig] = useState(() =>
    readProviderConfig(NPS_PROVIDER_CONFIG_KEY, npsProviderCatalog, defaultNpsProviderConfig),
  );
  const [npsChallans, setNpsChallans] = useState<NpsChallanBatch[]>([
    { id: 'chl-mar-2026', month: 'Mar 2026', employees: 436, amount: 3924000, status: 'Draft', dueDate: '05 Apr 2026' },
    { id: 'chl-feb-2026', month: 'Feb 2026', employees: 424, amount: 3782000, status: 'Uploaded', dueDate: '05 Mar 2026' },
    { id: 'chl-jan-2026', month: 'Jan 2026', employees: 418, amount: 3669000, status: 'Reconciled', dueDate: '05 Feb 2026' },
  ]);

  useEffect(() => {
    localStorage.setItem(NPS_POLICY_KEY, JSON.stringify(npsPolicy));
  }, [npsPolicy]);

  useEffect(() => {
    localStorage.setItem(SALARY_PROVIDER_CONFIG_KEY, JSON.stringify(salaryProviderConfig));
  }, [salaryProviderConfig]);

  useEffect(() => {
    localStorage.setItem(NPS_PROVIDER_CONFIG_KEY, JSON.stringify(npsProviderConfig));
  }, [npsProviderConfig]);

  const updateEmployeeRecord = (employeeId: string, updater: (employee: any) => any) => {
    setEmployees(prev => prev.map(emp => (emp.id === employeeId ? updater(emp) : emp)));
    setSelectedEmployee((prev: any) => (prev?.id === employeeId ? updater(prev) : prev));
  };

  const toggleProviderAvailability = (
    providerId: string,
    setConfig: React.Dispatch<React.SetStateAction<{ enabledIds: string[]; defaultId: string }>>,
    fallbackDefaultId: string,
  ) => {
    setConfig((prev) => {
      const isEnabled = prev.enabledIds.includes(providerId);
      if (isEnabled && prev.enabledIds.length === 1) return prev;

      const enabledIds = isEnabled
        ? prev.enabledIds.filter((id) => id !== providerId)
        : [...prev.enabledIds, providerId];

      return {
        enabledIds,
        defaultId: enabledIds.includes(prev.defaultId) ? prev.defaultId : enabledIds[0] || fallbackDefaultId,
      };
    });
  };

  const setDefaultProvider = (
    providerId: string,
    setConfig: React.Dispatch<React.SetStateAction<{ enabledIds: string[]; defaultId: string }>>,
  ) => {
    setConfig((prev) => ({
      enabledIds: prev.enabledIds.includes(providerId) ? prev.enabledIds : [...prev.enabledIds, providerId],
      defaultId: providerId,
    }));
  };

  const npsEmployees = employees.filter(emp => emp.nps.enrollmentStatus === 'Enrolled');
  const npsEligibleEmployees = employees.filter(emp => emp.nps.enrollmentStatus !== 'Enrolled');
  const npsPendingPayroll = employees.filter(emp => emp.nps.payrollStatus === 'Pending with payroll');
  const npsPendingLifecycle = employees.filter(emp => emp.nps.lifecycleEvent !== 'Steady state').slice(0, 6);
  const npsAdoptionRate = Math.round((npsEmployees.length / employees.length) * 100);
  const npsMonthlyEmployeeContribution = npsEmployees.reduce((sum, emp) => sum + emp.nps.contributionAmount, 0);
  const npsMonthlyEmployerContribution = npsEmployees.reduce((sum, emp) => sum + emp.nps.employerContributionAmount, 0);
  const npsContributionBacklog = npsPendingPayroll.reduce((sum, emp) => sum + emp.nps.recommendedContribution, 0);
  const npsLinkedPrans = employees.filter((emp) => emp.nps.pranStatus.includes('Active') || emp.nps.pranStatus.includes('Existing')).length;
  const npsInvitesSent = employees.filter((emp) => emp.nps.enrollmentStatus === 'Invitation sent').length;
  const npsPendingAction = employees.filter((emp) =>
    emp.nps.enrollmentStatus === 'e-KYC pending' ||
    emp.nps.enrollmentStatus === 'PRAN linking' ||
    emp.nps.enrollmentStatus === 'Payroll pending'
  ).length;
  const npsAverageContribution = npsEmployees.length > 0 ? Math.round(npsMonthlyEmployeeContribution / npsEmployees.length) : 0;
  const npsTotalMonthlyFlow = npsMonthlyEmployeeContribution + npsMonthlyEmployerContribution;
  const enabledSalaryProvidersCount = salaryProviderConfig.enabledIds.length;
  const enabledNpsProvidersCount = npsProviderConfig.enabledIds.length;

  type HRNudgeType =
    | 'salary-account'
    | 'sip'
    | 'nps'
    | 'topup-insurance'
    | 'nominee';

  type HRNudge = {
    id: string;
    employeeId: string;
    employeeEmail: string;
    employeeName: string;
    type: HRNudgeType;
    title: string;
    message: string;
    createdAt: number;
    createdBy: string;
    acknowledgedAt?: number;
  };

  const NUDGES_KEY = 'sb_hr_nudges_v1';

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

  const saveNudges = (nudges: HRNudge[]) => {
    localStorage.setItem(NUDGES_KEY, JSON.stringify(nudges));
  };

  const nudgeOptions: Array<{ type: HRNudgeType; title: string; message: (emp: any) => string }> = [
    {
      type: 'salary-account',
      title: 'Complete salary account setup',
      message: (emp) => `Hi ${String(emp?.name || '').split(' ')[0] || 'there'}, please complete your salary account activation so salary credits route seamlessly.`
    },
    {
      type: 'sip',
      title: 'Start a monthly SIP',
      message: (emp) => `Hi ${String(emp?.name || '').split(' ')[0] || 'there'}, start a monthly SIP to build long-term wealth. You can begin with a small amount and step up later.`
    },
    {
      type: 'nps',
      title: 'Enable NPS payroll contribution',
      message: (emp) => `Hi ${String(emp?.name || '').split(' ')[0] || 'there'}, enable NPS payroll contribution to boost your retirement savings. It takes just a few minutes to set up.`
    },
    {
      type: 'topup-insurance',
      title: 'Buy top-up health insurance',
      message: (emp) => `Hi ${String(emp?.name || '').split(' ')[0] || 'there'}, consider adding a top-up health plan for extra coverage at a low premium over your base cover.`
    },
    {
      type: 'nominee',
      title: 'Update nominees',
      message: (emp) => `Hi ${String(emp?.name || '').split(' ')[0] || 'there'}, please update nominees for your salary account and policies to keep your records up to date.`
    }
  ];

  const [nudgeType, setNudgeType] = useState<HRNudgeType>('salary-account');
  const [nudgeNote, setNudgeNote] = useState<string>('');
  const [lastNudgeSent, setLastNudgeSent] = useState<{ employeeId: string; at: number } | null>(null);
  const [quickNudgeOpen, setQuickNudgeOpen] = useState(false);
  const [quickNudgeEmployee, setQuickNudgeEmployee] = useState<any | null>(null);
  const [benefitsSection, setBenefitsSection] = useState<'banking' | 'retirement' | 'insurance' | 'investments'>('banking');
  const [npsSection, setNpsSection] = useState<'summary' | 'employees' | 'operations' | 'providers'>('summary');
  const [npsEmployeeSearch, setNpsEmployeeSearch] = useState('');
  const [npsEmployeeStatusFilter, setNpsEmployeeStatusFilter] = useState<'all' | 'enrolled' | 'invited' | 'pending' | 'not-invited'>('all');
  const [npsEmployeePayrollFilter, setNpsEmployeePayrollFilter] = useState<'all' | 'active' | 'pending' | 'not-started'>('all');
  const [npsEmployeeDepartmentFilter, setNpsEmployeeDepartmentFilter] = useState('all');
  const [npsSelectedEmployeeIds, setNpsSelectedEmployeeIds] = useState<string[]>([]);
  const [npsCampaignOpen, setNpsCampaignOpen] = useState(false);
  const [npsCampaignMode, setNpsCampaignMode] = useState<'invite' | 'reminder'>('invite');
  const [npsCampaignMessage, setNpsCampaignMessage] = useState('');
  const [npsBulkActionResult, setNpsBulkActionResult] = useState<{ mode: 'invite' | 'reminder'; count: number } | null>(null);
  const [recentlyInvitedNpsEmployeeIds, setRecentlyInvitedNpsEmployeeIds] = useState<string[]>([]);

  const npsFilteredEmployeeRows = useMemo(() => {
    const search = npsEmployeeSearch.trim().toLowerCase();
    return [...employees]
      .filter((emp) => {
        if (search) {
          const haystack = `${emp.name} ${emp.id} ${emp.department} ${emp.nps.pran}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        if (npsEmployeeDepartmentFilter !== 'all' && emp.department !== npsEmployeeDepartmentFilter) return false;
        if (npsEmployeeStatusFilter === 'enrolled' && emp.nps.enrollmentStatus !== 'Enrolled') return false;
        if (npsEmployeeStatusFilter === 'invited' && emp.nps.enrollmentStatus !== 'Invitation sent') return false;
        if (npsEmployeeStatusFilter === 'pending' && !['e-KYC pending', 'PRAN linking', 'Payroll pending'].includes(emp.nps.enrollmentStatus)) return false;
        if (npsEmployeeStatusFilter === 'not-invited' && emp.nps.enrollmentStatus !== 'Not invited') return false;
        if (npsEmployeePayrollFilter === 'active' && emp.nps.payrollStatus !== 'Active') return false;
        if (npsEmployeePayrollFilter === 'pending' && emp.nps.payrollStatus !== 'Pending with payroll') return false;
        if (npsEmployeePayrollFilter === 'not-started' && emp.nps.payrollStatus !== 'Not started') return false;
        return true;
      })
      .sort((a, b) => {
        const priority = (status: string) => {
          if (status === 'Not invited') return 0;
          if (status === 'Invitation sent') return 1;
          if (status === 'e-KYC pending') return 2;
          if (status === 'PRAN linking') return 3;
          if (status === 'Payroll pending') return 4;
          if (status === 'Enrolled') return 5;
          return 6;
        };
        const statusDelta = priority(a.nps.enrollmentStatus) - priority(b.nps.enrollmentStatus);
        if (statusDelta !== 0) return statusDelta;
        return b.nps.contributionAmount - a.nps.contributionAmount;
      })
      .slice(0, 50);
  }, [
    employees,
    npsEmployeeDepartmentFilter,
    npsEmployeePayrollFilter,
    npsEmployeeSearch,
    npsEmployeeStatusFilter,
  ]);
  const npsSelectedEmployees = employees.filter((emp) => npsSelectedEmployeeIds.includes(emp.id));
  const npsInviteTargets = npsSelectedEmployees.filter((emp) => emp.nps.enrollmentStatus === 'Not invited');
  const npsReminderTargets = npsSelectedEmployees.filter((emp) => emp.nps.enrollmentStatus !== 'Enrolled');
  const npsInviteSkippedCount = npsSelectedEmployees.length - npsInviteTargets.length;
  const npsReminderSkippedCount = npsSelectedEmployees.length - npsReminderTargets.length;
  const allVisibleNpsRowsSelected =
    npsFilteredEmployeeRows.length > 0 &&
    npsFilteredEmployeeRows.every((emp) => npsSelectedEmployeeIds.includes(emp.id));

  const handleSendNudge = (emp: any) => {
    const selected = nudgeOptions.find(o => o.type === nudgeType) || nudgeOptions[0];
    const now = Date.now();
    const next: HRNudge = {
      id: `n_${now}_${Math.random().toString(16).slice(2)}`,
      employeeId: emp?.id || '',
      employeeEmail: emp?.email || '',
      employeeName: emp?.name || '',
      type: selected.type,
      title: selected.title,
      message: (nudgeNote || selected.message(emp)).trim(),
      createdAt: now,
      createdBy: 'HR Admin'
    };
    const curr = loadNudges();
    saveNudges([next, ...curr].slice(0, 200));
    setLastNudgeSent({ employeeId: emp?.id || '', at: now });
    setTimeout(() => setLastNudgeSent(null), 3000);
    setNudgeNote('');
  };

  const openQuickNudge = (emp: any) => {
    setQuickNudgeEmployee(emp);
    setQuickNudgeOpen(true);
  };

  const isSentRecentlyFor = (empId?: string) => {
    if (!empId || !lastNudgeSent) return false;
    if (lastNudgeSent.employeeId !== empId) return false;
    return Date.now() - lastNudgeSent.at < 3000;
  };

  const [benefits, setBenefits] = useState([
    {
      id: 1,
      name: 'Corporate Salary Account',
      description: 'Salary account setup and conversion for employees',
      category: 'Salary',
      enabled: true,
      eligibility: 'All employees',
      utilizationRate: 68,
      totalUsers: 847
    },
    {
      id: 2,
      name: 'Mutual Fund SIP Program',
      description: 'Curated SIPs with payroll auto-debit option',
      category: 'Investments',
      enabled: true,
      eligibility: 'All employees',
      utilizationRate: 45,
      totalUsers: 562
    },
    {
      id: 3,
      name: 'Group Health Insurance',
      description: 'Comprehensive health coverage for family',
      category: 'Insurance',
      enabled: true,
      eligibility: 'All employees',
      utilizationRate: 89,
      totalUsers: 1109
    },
    {
      id: 4,
      name: 'National Pension System (NPS)',
      description: 'Retirement savings via NPS payroll contributions',
      category: 'Retirement',
      enabled: true,
      eligibility: 'All employees',
      utilizationRate: 34,
      totalUsers: 424
    },
    {
      id: 5,
      name: 'Term Life Insurance',
      description: 'Pure protection cover for employees',
      category: 'Insurance',
      enabled: true,
      eligibility: 'All employees',
      utilizationRate: 12,
      totalUsers: 150
    },
    {
      id: 6,
      name: 'Accident Insurance',
      description: 'Personal accident cover for employees',
      category: 'Insurance',
      enabled: false,
      eligibility: 'All employees',
      utilizationRate: 0,
      totalUsers: 0
    },
  ]);
  const activeBenefitsSection = activeTab === 'nps' ? 'retirement' : benefitsSection;
  const enabledBenefitsCount = benefits.filter((benefit) => benefit.enabled).length;
  const benefitsByCategory = {
    banking: benefits.filter((benefit) => benefit.category === 'Salary'),
    retirement: benefits.filter((benefit) => benefit.category === 'Retirement'),
    insurance: benefits.filter((benefit) => benefit.category === 'Insurance'),
    investments: benefits.filter((benefit) => benefit.category === 'Investments'),
  };

  const hrmsProviders = [
    { id: 'workday', name: 'Workday', icon: '💼', popular: true },
    { id: 'bamboohr', name: 'BambooHR', icon: '🎋', popular: true },
    { id: 'sap', name: 'SAP SuccessFactors', icon: '🏢', popular: true },
    { id: 'adp', name: 'ADP Workforce', icon: '📊', popular: false },
    { id: 'oracle', name: 'Oracle HCM', icon: '☁️', popular: false },
    { id: 'zoho', name: 'Zoho People', icon: '👥', popular: false },
  ];

  const handleProviderSelect = (providerId: string) => {
    setSelectedProvider(providerId);
  };

  const handleContinueToCredentials = () => {
    if (selectedProvider) {
      setSyncStep('credentials');
    }
  };

  const handleContinueToDataPoints = () => {
    if (credentials.apiKey && credentials.domain) {
      setSyncStep('datapoints');
    }
  };

  const toggleDataPoint = (id: string) => {
    setDataPoints(prev => prev.map(dp => 
      dp.id === id && !dp.required ? { ...dp, enabled: !dp.enabled } : dp
    ));
  };

  const handleConnect = async () => {
    setSyncStep('connecting');
    // Simulate connection
    await new Promise(resolve => setTimeout(resolve, 3000));
    setSyncStep('success');
    localStorage.setItem('hrms_setup_complete', 'true');
    localStorage.setItem('hrms_provider', selectedProvider);
    localStorage.setItem('hrms_datapoints', JSON.stringify(dataPoints));
    setTimeout(() => {
      setIsSetupComplete(true);
      setShowSetup(false);
      setSyncStep('provider');
      setSelectedProvider('');
      setCredentials({ apiKey: '', domain: '' });
      // Navigate to overview after setup completion
      onTabChange('overview');
    }, 2500);
  };

  const startSetup = () => {
    setShowSetup(true);
    setSyncStep('provider');
  };

  const toggleBenefit = (benefitId: number) => {
    setBenefits(prev => prev.map(benefit => 
      benefit.id === benefitId ? { ...benefit, enabled: !benefit.enabled } : benefit
    ));
  };

  const handleViewEmployee = (emp: any) => {
    setSelectedEmployee(emp);
    setShowEmployeeDetail(true);
    onTabChange('employees');
  };

  const openNpsCampaign = (mode: 'invite' | 'reminder') => {
    setNpsCampaignMode(mode);
    setNpsCampaignMessage(
      mode === 'invite'
        ? 'You are eligible to join the company NPS program. Complete your enrollment to start retirement contributions.'
        : 'Please review and complete your pending NPS setup so payroll contributions can begin on time.'
    );
    setNudgeType('nps');
    setNpsCampaignOpen(true);
  };

  const toggleNpsEmployeeSelection = (employeeId: string) => {
    setNpsSelectedEmployeeIds((prev) =>
      prev.includes(employeeId) ? prev.filter((id) => id !== employeeId) : [...prev, employeeId]
    );
  };

  const toggleSelectAllVisibleNpsEmployees = () => {
    const visibleIds = npsFilteredEmployeeRows.map((emp) => emp.id);
    setNpsSelectedEmployeeIds((prev) => {
      if (visibleIds.every((id) => prev.includes(id))) {
        return prev.filter((id) => !visibleIds.includes(id));
      }
      return Array.from(new Set([...prev, ...visibleIds]));
    });
  };

  const clearSelectedNpsEmployees = () => {
    setNpsSelectedEmployeeIds([]);
  };

  const isRecentlyInvitedToNps = (employeeId: string) => recentlyInvitedNpsEmployeeIds.includes(employeeId);

  const handleBulkInviteEmployeesToNps = () => {
    if (npsInviteTargets.length === 0) return;
    const targetIds = new Set(npsInviteTargets.map((emp) => emp.id));
    const invitedIds = Array.from(targetIds);
    let invited = 0;
    setEmployees(prev =>
      prev.map(emp => {
        if (!targetIds.has(emp.id)) return emp;
        invited += 1;
        return {
          ...emp,
          nps: {
            ...emp.nps,
            invitationStatus: 'Sent',
            enrollmentStatus: 'Invitation sent',
            lifecycleEvent: emp.nps.lifecycleEvent === 'Steady state' ? 'New joiner' : emp.nps.lifecycleEvent,
          }
        };
      })
    );
    setRecentlyInvitedNpsEmployeeIds(invitedIds);
    setTimeout(() => {
      setRecentlyInvitedNpsEmployeeIds((prev) => prev.filter((id) => !targetIds.has(id)));
    }, 6000);
    setNpsSelectedEmployeeIds((prev) => prev.filter((id) => !targetIds.has(id)));
    setNpsBulkActionResult({ mode: 'invite', count: invited });
    setNpsCampaignOpen(false);
  };

  const handleBulkNpsReminder = () => {
    if (npsReminderTargets.length === 0) return;
    const selected = nudgeOptions.find(o => o.type === 'nps') || nudgeOptions[0];
    const now = Date.now();
    const nextNudges = npsReminderTargets.map((emp, index) => ({
      id: `n_bulk_${now}_${index}_${Math.random().toString(16).slice(2)}`,
      employeeId: emp.id,
      employeeEmail: emp.email,
      employeeName: emp.name,
      type: selected.type,
      title: selected.title,
      message: (npsCampaignMessage || selected.message(emp)).trim(),
      createdAt: now + index,
      createdBy: 'HR Admin',
    }));
    const curr = loadNudges();
    saveNudges([...nextNudges, ...curr].slice(0, 200));
    setNpsSelectedEmployeeIds((prev) => prev.filter((id) => !npsReminderTargets.some((emp) => emp.id === id)));
    setNpsBulkActionResult({ mode: 'reminder', count: nextNudges.length });
    setNpsCampaignOpen(false);
  };

  const updateNpsPolicy = <K extends keyof NpsPolicy,>(key: K, value: NpsPolicy[K]) => {
    setNpsPolicy(prev => ({ ...prev, [key]: value }));
  };

  const updateChallanStatus = (batchId: string, status: NpsChallanBatch['status']) => {
    setNpsChallans(prev => prev.map(batch => (batch.id === batchId ? { ...batch, status } : batch)));
  };

  const resolveLifecycleEvent = (employeeId: string) => {
    updateEmployeeRecord(employeeId, (emp) => ({
      ...emp,
      nps: {
        ...emp.nps,
        lifecycleEvent: 'Steady state',
      }
    }));
  };

  return (
    <PageTransition pageKey={activeTab}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Optional HRMS Setup Flow (manual trigger) */}
      {showSetup ? (
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-[hsl(var(--primary))] to-purple-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Welcome to HR Portal</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">Let's connect your HRMS to get started</p>
          </div>

          {/* Progress Indicator */}
          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center space-x-2">
              <div className={`flex items-center ${syncStep === 'provider' ? 'text-primary' : syncStep !== 'provider' ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center font-semibold text-xs ${
                  syncStep === 'provider' ? 'bg-primary text-white' : 
                  syncStep !== 'provider' ? 'bg-green-600 text-white' : 
                  'bg-gray-200 dark:bg-gray-700'
                }`}>
                  {syncStep !== 'provider' ? '✓' : '1'}
                </div>
                <span className="ml-1.5 text-xs font-medium hidden sm:inline">Provider</span>
              </div>
              <div className="w-8 h-0.5 bg-gray-300 dark:bg-gray-600"></div>
              <div className={`flex items-center ${syncStep === 'credentials' ? 'text-primary' : ['datapoints', 'connecting', 'success'].includes(syncStep) ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center font-semibold text-xs ${
                  syncStep === 'credentials' ? 'bg-primary text-white' : 
                  ['datapoints', 'connecting', 'success'].includes(syncStep) ? 'bg-green-600 text-white' : 
                  'bg-gray-200 dark:bg-gray-700'
                }`}>
                  {['datapoints', 'connecting', 'success'].includes(syncStep) ? '✓' : '2'}
                </div>
                <span className="ml-1.5 text-xs font-medium hidden sm:inline">Credentials</span>
              </div>
              <div className="w-8 h-0.5 bg-gray-300 dark:bg-gray-600"></div>
              <div className={`flex items-center ${syncStep === 'datapoints' ? 'text-primary' : ['connecting', 'success'].includes(syncStep) ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center font-semibold text-xs ${
                  syncStep === 'datapoints' ? 'bg-primary text-white' : 
                  ['connecting', 'success'].includes(syncStep) ? 'bg-green-600 text-white' : 
                  'bg-gray-200 dark:bg-gray-700'
                }`}>
                  {['connecting', 'success'].includes(syncStep) ? '✓' : '3'}
                </div>
                <span className="ml-1.5 text-xs font-medium hidden sm:inline">Data Points</span>
              </div>
            </div>
          </div>

          {/* Setup Content Card */}
          <Card className="p-6">
            {/* Step 1: Choose Provider */}
            {syncStep === 'provider' && (
              <>
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                    Select Your HRMS Provider
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Choose your HR management system to connect
                  </p>
                </div>
                
                <div className="mb-5">
                  <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3">Popular Providers</h4>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    {hrmsProviders.filter(p => p.popular).map((provider) => (
                      <button
                        key={provider.id}
                        onClick={() => handleProviderSelect(provider.id)}
                        className={`p-3 rounded-lg border-2 transition-all hover:scale-105 ${
                          selectedProvider === provider.id
                            ? 'border-primary bg-blue-50 dark:bg-blue-900/20 shadow-md'
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                      >
                        <div className="text-2xl mb-1">{provider.icon}</div>
                        <div className="text-xs font-semibold text-gray-900 dark:text-white">{provider.name}</div>
                      </button>
                    ))}
                  </div>
                  
                  <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3">Other Providers</h4>
                  <div className="grid grid-cols-3 gap-3">
                    {hrmsProviders.filter(p => !p.popular).map((provider) => (
                      <button
                        key={provider.id}
                        onClick={() => handleProviderSelect(provider.id)}
                        className={`p-3 rounded-lg border-2 transition-all hover:scale-105 ${
                          selectedProvider === provider.id
                            ? 'border-primary bg-blue-50 dark:bg-blue-900/20 shadow-md'
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                      >
                        <div className="text-2xl mb-1">{provider.icon}</div>
                        <div className="text-xs font-semibold text-gray-900 dark:text-white">{provider.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
                
                <Button 
                  onClick={handleContinueToCredentials} 
                  disabled={!selectedProvider}
                  className="w-full h-10 text-sm font-semibold"
                >
                  Continue
                  <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Button>
              </>
            )}

            {/* Step 2: Enter Credentials */}
            {syncStep === 'credentials' && (
              <>
                <div className="mb-5">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                    Connect to {hrmsProviders.find(p => p.id === selectedProvider)?.name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Enter your API credentials to establish connection
                  </p>
                </div>

                <div className="space-y-4 mb-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-1.5">
                      Company Domain
                    </label>
                    <Input
                      type="text"
                      placeholder="yourcompany.workday.com"
                      value={credentials.domain}
                      onChange={(e) => setCredentials({ ...credentials, domain: e.target.value })}
                      className="h-10"
                    />
                    <p className="text-xs text-gray-500 mt-1">Your organization's HRMS domain</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-1.5">
                      API Key / Token
                    </label>
                    <Input
                      type="password"
                      placeholder="Enter your API key"
                      value={credentials.apiKey}
                      onChange={(e) => setCredentials({ ...credentials, apiKey: e.target.value })}
                      className="h-10"
                    />
                    <p className="text-xs text-gray-500 mt-1">Secure token for API access</p>
                  </div>

                  <div className="bg-blue-50 dark:bg-gray-800 rounded-lg p-3">
                    <p className="text-xs font-semibold text-gray-900 dark:text-white mb-1">
                      🔒 Your data is secure
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      All credentials are encrypted and stored securely.
                    </p>
                  </div>
                </div>
                
                <div className="flex space-x-3">
                  <Button 
                    variant="outline" 
                    onClick={() => setSyncStep('provider')} 
                    className="h-10 text-sm font-semibold px-4"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back
                  </Button>
                  <Button 
                    onClick={handleContinueToDataPoints} 
                    disabled={!credentials.apiKey || !credentials.domain}
                    className="flex-1 h-10 text-sm font-semibold"
                  >
                    Continue
                    <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </Button>
                </div>
              </>
            )}

            {/* Step 3: Data Points Configuration */}
            {syncStep === 'datapoints' && (
              <>
                <div className="mb-5">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                    Configure Data Points
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Select what employee data you want to sync and share
                  </p>
                </div>

                <div className="space-y-4 mb-5 max-h-[400px] overflow-y-auto pr-2">
                  {/* Basic Information */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                      <Users className="w-3 h-3 mr-1.5" />
                      Basic Information
                    </h4>
                    <div className="space-y-2">
                      {dataPoints.filter(dp => dp.category === 'basic').map((dp) => (
                        <div key={dp.id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {dp.label}
                              {dp.required && <span className="ml-1.5 text-xs text-red-600">*Required</span>}
                            </p>
                            <p className="text-xs text-gray-500">{dp.description}</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer ml-3">
                            <input
                              type="checkbox"
                              checked={dp.enabled}
                              disabled={dp.required}
                              onChange={() => toggleDataPoint(dp.id)}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-300 dark:peer-focus:ring-purple-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-primary peer-disabled:opacity-50"></div>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Financial Data */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                      <CreditCard className="w-3 h-3 mr-1.5" />
                      Financial Information
                    </h4>
                    <div className="space-y-2">
                      {dataPoints.filter(dp => dp.category === 'financial').map((dp) => (
                        <div key={dp.id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {dp.label}
                              {dp.required && <span className="ml-1.5 text-xs text-red-600">*Required</span>}
                            </p>
                            <p className="text-xs text-gray-500">{dp.description}</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer ml-3">
                            <input
                              type="checkbox"
                              checked={dp.enabled}
                              disabled={dp.required}
                              onChange={() => toggleDataPoint(dp.id)}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-300 dark:peer-focus:ring-purple-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-primary peer-disabled:opacity-50"></div>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Performance Data */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                      <BarChart3 className="w-3 h-3 mr-1.5" />
                      Performance & Other
                    </h4>
                    <div className="space-y-2">
                      {dataPoints.filter(dp => dp.category === 'performance').map((dp) => (
                        <div key={dp.id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {dp.label}
                              {dp.required && <span className="ml-1.5 text-xs text-red-600">*Required</span>}
                            </p>
                            <p className="text-xs text-gray-500">{dp.description}</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer ml-3">
                            <input
                              type="checkbox"
                              checked={dp.enabled}
                              disabled={dp.required}
                              onChange={() => toggleDataPoint(dp.id)}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-300 dark:peer-focus:ring-purple-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-primary peer-disabled:opacity-50"></div>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-blue-50 dark:bg-gray-800 rounded-lg p-3">
                    <p className="text-xs font-semibold text-gray-900 dark:text-white mb-1">Privacy & Security</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Required fields are necessary for core functionality. You can modify these settings later.
                    </p>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <Button 
                    variant="outline" 
                    onClick={() => setSyncStep('credentials')} 
                    className="h-10 text-sm font-semibold px-4"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back
                  </Button>
                  <Button 
                    onClick={handleConnect} 
                    className="flex-1 h-10 text-sm font-semibold"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Connect & Sync
                  </Button>
                </div>
              </>
            )}

            {/* Step 4: Connecting */}
            {syncStep === 'connecting' && (
              <div className="text-center py-8">
                <div className="relative w-20 h-20 mx-auto mb-6">
                  <div className="absolute inset-0 border-4 border-blue-200 dark:border-gray-700 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-t-blue-600 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
                  <div className="absolute inset-0 m-auto w-10 h-10 text-3xl flex items-center justify-center">
                    {hrmsProviders.find(p => p.id === selectedProvider)?.icon}
                  </div>
                </div>
                
                <p className="text-xl font-bold text-gray-900 dark:text-white mb-2">Connecting to {hrmsProviders.find(p => p.id === selectedProvider)?.name}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Please wait while we sync your employee data...</p>
                
                <div className="max-w-sm mx-auto space-y-3">
                  {[
                    { icon: '🔐', text: 'Authenticating credentials...', delay: 0 },
                    { icon: '👥', text: 'Fetching employee directory...', delay: 200 },
                    { icon: '💰', text: 'Syncing compensation data...', delay: 400 },
                  ].map((step, idx) => (
                    <div 
                      key={idx} 
                      className="flex items-center space-x-3 p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm"
                    >
                      <div className="text-xl animate-pulse">{step.icon}</div>
                      <span className="text-gray-700 dark:text-gray-300">{step.text}</span>
                      <div className="ml-auto">
                        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 5: Success */}
            {syncStep === 'success' && (
              <div className="text-center py-8">
                <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center mx-auto mb-5 animate-bounce">
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Connected Successfully! 🎉
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                  Your {hrmsProviders.find(p => p.id === selectedProvider)?.name} data is now synced
                </p>

                <div className="max-w-md mx-auto bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-3 text-left">
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-0.5">Employees Synced</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">1,247</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-0.5">Departments</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">12</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      ) : (
        /* Always show HR Portal content (no HRMS-blocking empty state) */
        <>
      {/* Header with Sync Button */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">HR Portal</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Manage employee benefits and financial products</p>
        </div>
        <div className="flex items-center space-x-4">
            <Button variant="outline" onClick={startSetup}>
              Manage HRMS
            </Button>
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 border-green-200">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
              HRMS Connected
            </Badge>
        </div>
      </div>

       {/* Overview Tab */}
       {activeTab === 'overview' && (
         <div className="space-y-6">
           {/* First Row: 2 Top Cards + Product Adoption */}
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
             {/* Top Cards - Takes 1 column */}
             <div className="flex flex-col gap-6">
               <Card className="p-6 flex-1">
                 <div className="flex items-center justify-between mb-2">
                   <p className="text-sm text-gray-600 dark:text-gray-400">Total Employees</p>
                   <Users className="w-5 h-5 text-blue-600" />
                 </div>
                 <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalEmployees.toLocaleString()}</p>
                 <div className="flex items-center mt-2 text-xs text-green-600">
                   <TrendingUp className="w-3 h-3 mr-1" />
                   <span>+{stats.monthlyGrowth}% this month</span>
                 </div>
               </Card>

               <Card className="p-6 flex-1">
                 <div className="flex items-center justify-between mb-2">
                   <p className="text-sm text-gray-600 dark:text-gray-400">Active Products</p>
                   <CreditCard className="w-5 h-5 text-purple-600" />
                 </div>
                 <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.activeProducts.toLocaleString()}</p>
                 <p className="text-xs text-gray-500 mt-2">{stats.activeEnrollments} active enrollments</p>
               </Card>
             </div>

             {/* Product Adoption Chart - Takes 2 columns */}
             <Card className="p-6 lg:col-span-2">
               <div className="flex items-center justify-between mb-4">
                 <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Product Adoption Rate</h3>
                 <BarChart3 className="w-5 h-5 text-gray-400" />
               </div>
               <div className="space-y-4">
                 {[
                   { name: 'Group Insurance', value: 89, employees: 1109, color: 'bg-green-500' },
                   { name: 'Salary Accounts', value: 68, employees: 847, color: 'bg-blue-500' },
                   { name: 'Mutual Fund SIP', value: 45, employees: 562, color: 'bg-purple-500' },
                   { name: 'NPS', value: 34, employees: 424, color: 'bg-orange-500' },
                   { name: 'Term Life', value: 12, employees: 150, color: 'bg-pink-500' },
                 ].map((item, idx) => (
                   <div key={idx}>
                     <div className="flex items-center justify-between text-sm mb-2">
                       <span className="text-gray-900 dark:text-white font-medium">{item.name}</span>
                       <div className="flex items-center gap-2">
                         <span className="text-xs text-gray-500">{item.employees.toLocaleString()}</span>
                         <span className="text-gray-600 dark:text-gray-400 font-semibold min-w-[3rem] text-right">{item.value}%</span>
                       </div>
                     </div>
                     <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                       <div className={`${item.color} h-3 rounded-full transition-all duration-500`} style={{ width: `${item.value}%` }} />
                     </div>
                   </div>
                 ))}
               </div>
             </Card>
           </div>

            <Card className="p-5 border border-gray-200">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-gray-500">NPS Snapshot</p>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-2">Retirement program at a glance</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Keep Overview lightweight while still surfacing adoption, pending action, and contribution flow.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setBenefitsSection('retirement');
                    onTabChange('benefits');
                  }}
                >
                  Open retirement program
                </Button>
              </div>
              <div className="grid md:grid-cols-4 gap-3 mt-5">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Opted in</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{npsEmployees.length}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Adoption</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{npsAdoptionRate}%</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Pending action</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{npsPendingAction}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Monthly flow</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{formatCurrency(npsTotalMonthlyFlow)}</p>
                </div>
              </div>
            </Card>

            {/* Recent Activity */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Activity</h3>
              <div className="space-y-3">
                {[
                 { action: '15 new employees onboarded', time: '2h ago', icon: Users },
                 { action: 'Salary account activated for Rajesh K.', time: '5h ago', icon: Building2 },
                 { action: 'Group insurance plan renewed', time: '1d ago', icon: CreditCard },
                 { action: 'HRMS data synced successfully', time: '2d ago', icon: BarChart3 },
               ].map((activity, idx) => {
                 const Icon = activity.icon;
                 return (
                   <div key={idx} className="flex items-center gap-3">
                     <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                       <Icon className="w-4 h-4 text-blue-600" />
                  </div>
                     <div className="flex-1 min-w-0">
                       <p className="text-sm text-gray-900 dark:text-white truncate">{activity.action}</p>
                       <p className="text-xs text-gray-500">{activity.time}</p>
              </div>
          </div>
                 );
               })}
            </div>
          </Card>
        </div>
      )}

      {/* Employees Tab */}
      {activeTab === 'employees' && !showEmployeeDetail && (
        <div className="space-y-6">
          {/* Search & Filter */}
          <Card className="p-4">
            <div className="flex flex-col space-y-4">
              <div className="flex items-center space-x-4">
                <Input
                  placeholder="Search employees by name, ID, or department..."
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  onClick={async () => {
                    if (isSyncingEmployees) return;
                    setIsSyncingEmployees(true);
                    // Simulate a short sync delay and update timestamp
                    await new Promise(r => setTimeout(r, 1200));
                    setLastSyncedAt(new Date().toLocaleString('en-IN'));
                    setIsSyncingEmployees(false);
                  }}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${isSyncingEmployees ? 'animate-spin' : ''}`} />
                  {isSyncingEmployees ? 'Syncing…' : 'Sync HRMS'}
                </Button>
              </div>
              
              {/* Visible Filters */}
              <div className="flex items-center gap-4 pt-2 border-t">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Filters:</span>
                
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 dark:text-gray-400">Department:</label>
                  <select 
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="text-sm border border-gray-300 dark:border-gray-600 rounded-md px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="all">All Departments</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Sales">Sales</option>
                    <option value="Operations">Operations</option>
                    <option value="HR">HR</option>
                    <option value="Finance">Finance</option>
                    <option value="Product">Product</option>
                    <option value="Design">Design</option>
                    <option value="Customer Success">Customer Success</option>
                    <option value="IT">IT</option>
                    <option value="Legal">Legal</option>
                    <option value="Administration">Administration</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 dark:text-gray-400">Status:</label>
                  <select 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="text-sm border border-gray-300 dark:border-gray-600 rounded-md px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 dark:text-gray-400">Score:</label>
                  <select 
                    value={scoreFilter}
                    onChange={(e) => setScoreFilter(e.target.value)}
                    className="text-sm border border-gray-300 dark:border-gray-600 rounded-md px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="all">All Scores</option>
                    <option value="high">High (80+)</option>
                    <option value="medium">Medium (60-79)</option>
                    <option value="low">Low (&lt;60)</option>
                  </select>
                </div>

                {(departmentFilter !== 'all' || statusFilter !== 'all' || scoreFilter !== 'all') && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setDepartmentFilter('all');
                      setStatusFilter('all');
                      setScoreFilter('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>
            <div className="px-4 py-2 text-xs text-gray-500">
              Last synced: {lastSyncedAt}
            </div>
          </Card>

          {/* Employee Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Employee</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Department</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Salary</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Tenure</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Fin. Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Products</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {employees
                    .filter(emp => {
                      if (departmentFilter !== 'all' && emp.department !== departmentFilter) return false;
                      if (statusFilter !== 'all' && emp.status !== statusFilter) return false;
                      if (scoreFilter === 'high' && emp.score < 80) return false;
                      if (scoreFilter === 'medium' && (emp.score < 60 || emp.score >= 80)) return false;
                      if (scoreFilter === 'low' && emp.score >= 60) return false;
                      return true;
                    })
                    .map((emp) => (
                    <tr key={emp.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{emp.name}</p>
                          <p className="text-xs text-gray-500">{emp.id}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{emp.department}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">₹{(emp.salary / 100000).toFixed(1)}L</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{emp.tenure}y</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge className={emp.score >= 80 ? 'bg-green-100 text-green-700' : emp.score >= 60 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}>
                          {emp.score}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{emp.products}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge className="bg-green-100 text-green-700">Active</Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openQuickNudge(emp)}
                            className="px-2"
                            title="Nudge employee"
                          >
                            <span className="relative inline-flex">
                              <Bell className="w-4 h-4" />
                              {isSentRecentlyFor(emp.id) && (
                                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-green-500 ring-2 ring-white" />
                              )}
                            </span>
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleViewEmployee(emp)}>View</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Benefits Workspace */}
      {(activeTab === 'benefits' || activeTab === 'nps') && (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                <Landmark className="w-3.5 h-3.5" />
                Benefits workspace
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mt-3">Benefits</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{enabledBenefitsCount}/{benefits.length} active</Badge>
              <Badge variant="secondary">{enabledSalaryProvidersCount} banks</Badge>
              <Badge variant="secondary">{enabledNpsProvidersCount} NPS providers</Badge>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'banking', label: 'Banking', icon: Building2, summary: `${enabledSalaryProvidersCount} partner banks` },
              { id: 'retirement', label: 'Retirement', icon: Wallet, summary: `${npsAdoptionRate}% NPS adoption` },
              { id: 'insurance', label: 'Insurance', icon: Shield, summary: `${benefitsByCategory.insurance.filter((item) => item.enabled).length} plans enabled` },
              { id: 'investments', label: 'Investments', icon: TrendingUp, summary: `${benefitsByCategory.investments.filter((item) => item.enabled).length} programs active` },
            ].map((section) => {
              const Icon = section.icon;
              const isActive = activeBenefitsSection === section.id;
              return (
                <button
                  key={section.id}
                  onClick={() => setBenefitsSection(section.id as typeof benefitsSection)}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all ${
                    isActive
                      ? 'border-primary bg-primary/5 text-primary shadow-sm'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className={`rounded-xl p-2 ${isActive ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{section.label}</p>
                    <p className="text-xs text-gray-500">{section.summary}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {npsBulkActionResult && activeBenefitsSection === 'retirement' && (
            <Card className="p-4 border border-green-200 bg-green-50">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-green-800">
                  {npsBulkActionResult.mode === 'invite'
                    ? `Invitations sent successfully to ${npsBulkActionResult.count} selected employees.`
                    : `NPS reminders prepared for ${npsBulkActionResult.count} employees from the current filtered view.`}
                </p>
                <Button variant="outline" size="sm" onClick={() => setNpsBulkActionResult(null)}>Dismiss</Button>
              </div>
            </Card>
          )}

          {activeBenefitsSection === 'banking' && (
            <div className="space-y-5">
              <Card className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Salary account partner banks</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">{enabledSalaryProvidersCount} enabled</Badge>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={benefitsByCategory.banking[0]?.enabled || false}
                        onChange={() => benefitsByCategory.banking[0] && toggleBenefit(benefitsByCategory.banking[0].id)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-200 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                    </label>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-5">
                  {salaryProviderCatalog.map((provider) => {
                    const enabled = salaryProviderConfig.enabledIds.includes(provider.id);
                    const isDefault = salaryProviderConfig.defaultId === provider.id;

                    return (
                      <div
                        key={provider.id}
                        className={`rounded-2xl border p-5 ${
                          enabled ? "border-blue-200 bg-blue-50/60" : "border-gray-200 bg-white"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div
                              className={`rounded-xl p-3 flex items-center justify-center overflow-hidden ${
                                provider.logoUrl ? 'bg-white border border-gray-200' : enabled ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {provider.logoUrl ? (
                                <img src={provider.logoUrl} alt={`${provider.name} logo`} className="h-6 w-6 object-contain" />
                              ) : (
                                <Landmark className="w-5 h-5" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-base font-semibold text-gray-900">{provider.name}</p>
                                {isDefault && <Badge className="bg-blue-100 text-blue-700 border-blue-200">Default</Badge>}
                              </div>
                              <p className="text-sm text-gray-600 mt-2">{provider.description}</p>
                              <div className="flex flex-wrap gap-2 mt-3">
                                <Badge variant="secondary">{provider.branch}</Badge>
                                <Badge variant="secondary">{provider.ifsc}</Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-200">
                          <label className="flex items-center gap-2 text-sm text-gray-700">
                            <input
                              type="radio"
                              name="salary-provider-default"
                              checked={isDefault}
                              onChange={() => setDefaultProvider(provider.id, setSalaryProviderConfig)}
                            />
                            Make default
                          </label>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={() =>
                                toggleProviderAvailability(provider.id, setSalaryProviderConfig, defaultSalaryProviderConfig.defaultId)
                              }
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-200 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {activeBenefitsSection === 'retirement' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'summary', label: 'Overview' },
                  { id: 'employees', label: 'Enrollment' },
                  { id: 'operations', label: 'Operations' },
                  { id: 'providers', label: 'Providers' },
                ].map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setNpsSection(section.id as 'summary' | 'employees' | 'operations' | 'providers')}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      npsSection === section.id
                        ? 'bg-primary text-white'
                        : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {section.label}
                  </button>
                ))}
              </div>

              {npsSection === 'summary' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    <Card className="p-5">
                      <p className="text-sm text-gray-500">Opted in</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{npsEmployees.length}</p>
                      <p className="text-xs text-gray-500 mt-2">{npsAdoptionRate}% of total employees</p>
                    </Card>
                    <Card className="p-5">
                      <p className="text-sm text-gray-500">Monthly flow</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{formatCurrency(npsTotalMonthlyFlow)}</p>
                      <p className="text-xs text-gray-500 mt-2">Employee + employer contribution combined</p>
                    </Card>
                    <Card className="p-5">
                      <p className="text-sm text-gray-500">Invites and pending</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{npsInvitesSent + npsPendingAction}</p>
                      <p className="text-xs text-gray-500 mt-2">{npsInvitesSent} invites live, {npsPendingAction} awaiting action</p>
                    </Card>
                    <Card className="p-5">
                      <p className="text-sm text-gray-500">Average employee contribution</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{formatCurrency(npsAverageContribution)}</p>
                      <p className="text-xs text-gray-500 mt-2">{npsLinkedPrans} active or linked PRAN records</p>
                    </Card>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                    <Card className="p-5 xl:col-span-2 border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-red-50">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div>
                          <p className="text-xs uppercase tracking-[0.18em] text-orange-700">Program focus</p>
                          <h3 className="text-xl font-bold text-gray-900 mt-2">Guide enrollment without overwhelming HR</h3>
                          <p className="text-sm text-gray-600 mt-2 max-w-2xl">
                            Keep invitations, contribution coverage, and first-payroll readiness at the center. Provider administration now lives in its own tab.
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => setNpsSection('employees')}>Open enrollment</Button>
                        </div>
                      </div>
                      <div className="grid md:grid-cols-3 gap-3 mt-5">
                        <div className="rounded-xl bg-white p-4 border border-orange-100">
                          <p className="text-xs text-gray-500">Eligible to invite</p>
                          <p className="text-xl font-bold text-gray-900 mt-1">{npsEligibleEmployees.length}</p>
                        </div>
                        <div className="rounded-xl bg-white p-4 border border-orange-100">
                          <p className="text-xs text-gray-500">Pending payroll start</p>
                          <p className="text-xl font-bold text-gray-900 mt-1">{npsPendingPayroll.length}</p>
                        </div>
                        <div className="rounded-xl bg-white p-4 border border-orange-100">
                          <p className="text-xs text-gray-500">Backlog amount</p>
                          <p className="text-xl font-bold text-gray-900 mt-1">{formatCurrency(npsContributionBacklog)}</p>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-5">
                      <h3 className="text-base font-semibold text-gray-900">Contribution mix</h3>
                      <div className="space-y-4 mt-4">
                        <div>
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span className="text-gray-600">Employee contribution</span>
                            <span className="font-semibold text-gray-900">{formatCurrency(npsMonthlyEmployeeContribution)}</span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                            <div className="h-full rounded-full bg-blue-600" style={{ width: `${npsTotalMonthlyFlow ? Math.round((npsMonthlyEmployeeContribution / npsTotalMonthlyFlow) * 100) : 0}%` }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span className="text-gray-600">Employer contribution</span>
                            <span className="font-semibold text-gray-900">{formatCurrency(npsMonthlyEmployerContribution)}</span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${npsTotalMonthlyFlow ? Math.round((npsMonthlyEmployerContribution / npsTotalMonthlyFlow) * 100) : 0}%` }} />
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {npsSection === 'employees' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card className="p-4">
                      <p className="text-xs text-gray-500">Opted</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{npsEmployees.length}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-xs text-gray-500">Invited</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{npsInvitesSent}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-xs text-gray-500">Awaiting action</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{npsPendingAction}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-xs text-gray-500">Avg monthly contribution</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(npsAverageContribution)}</p>
                    </Card>
                  </div>

                  <Card className="p-4">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                        <Input
                          value={npsEmployeeSearch}
                          onChange={(e) => setNpsEmployeeSearch(e.target.value)}
                          placeholder="Search by employee, ID, department, or PRAN..."
                          className="flex-1"
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            onClick={() => openNpsCampaign('reminder')}
                            disabled={npsSelectedEmployeeIds.length === 0}
                          >
                            Prepare reminder
                          </Button>
                          <Button
                            onClick={() => openNpsCampaign('invite')}
                            disabled={npsSelectedEmployeeIds.length === 0}
                          >
                            Invite employees
                          </Button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-200">
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600">Status:</label>
                          <select
                            value={npsEmployeeStatusFilter}
                            onChange={(e) => setNpsEmployeeStatusFilter(e.target.value as 'all' | 'enrolled' | 'invited' | 'pending' | 'not-invited')}
                            className="text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                          >
                            <option value="all">All</option>
                            <option value="enrolled">Opted in</option>
                            <option value="invited">Invited</option>
                            <option value="pending">Pending action</option>
                            <option value="not-invited">Not invited</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600">Payroll:</label>
                          <select
                            value={npsEmployeePayrollFilter}
                            onChange={(e) => setNpsEmployeePayrollFilter(e.target.value as 'all' | 'active' | 'pending' | 'not-started')}
                            className="text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                          >
                            <option value="all">All</option>
                            <option value="active">Active</option>
                            <option value="pending">Pending</option>
                            <option value="not-started">Not started</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600">Department:</label>
                          <select
                            value={npsEmployeeDepartmentFilter}
                            onChange={(e) => setNpsEmployeeDepartmentFilter(e.target.value)}
                            className="text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                          >
                            <option value="all">All Departments</option>
                            <option value="Engineering">Engineering</option>
                            <option value="Marketing">Marketing</option>
                            <option value="Sales">Sales</option>
                            <option value="Operations">Operations</option>
                            <option value="HR">HR</option>
                            <option value="Finance">Finance</option>
                            <option value="Product">Product</option>
                            <option value="Design">Design</option>
                            <option value="Customer Success">Customer Success</option>
                            <option value="IT">IT</option>
                            <option value="Legal">Legal</option>
                            <option value="Administration">Administration</option>
                          </select>
                        </div>
                        {(npsEmployeeSearch || npsEmployeeStatusFilter !== 'all' || npsEmployeePayrollFilter !== 'all' || npsEmployeeDepartmentFilter !== 'all') && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setNpsEmployeeSearch('');
                              setNpsEmployeeStatusFilter('all');
                              setNpsEmployeePayrollFilter('all');
                              setNpsEmployeeDepartmentFilter('all');
                            }}
                          >
                            Clear filters
                          </Button>
                        )}
                        <div className="ml-auto text-xs text-gray-500">
                          Showing {npsFilteredEmployeeRows.length} employees
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2">
                        <div className="text-sm text-gray-700">
                          {npsSelectedEmployeeIds.length === 0
                            ? 'Select employees with the checkbox column, then use Invite employees or Prepare reminder.'
                            : `${npsSelectedEmployeeIds.length} employee${npsSelectedEmployeeIds.length === 1 ? '' : 's'} selected. ${
                                npsInviteTargets.length > 0
                                  ? `${npsInviteTargets.length} can be invited. `
                                  : ''
                              }${npsReminderTargets.length > 0 ? `${npsReminderTargets.length} can be reminded.` : ''}`}
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={toggleSelectAllVisibleNpsEmployees}>
                            {allVisibleNpsRowsSelected ? 'Unselect visible' : 'Select visible'}
                          </Button>
                          <Button variant="outline" size="sm" onClick={clearSelectedNpsEmployees} disabled={npsSelectedEmployeeIds.length === 0}>
                            Clear selection
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>

                  <Card className="overflow-hidden">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Employee participation</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                              <input
                                type="checkbox"
                                checked={allVisibleNpsRowsSelected}
                                onChange={toggleSelectAllVisibleNpsEmployees}
                                aria-label="Select all visible employees"
                              />
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Employee</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Contribution</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">PRAN</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Payroll</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                          {npsFilteredEmployeeRows.map((emp) => (
                            <tr key={emp.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <input
                                  type="checkbox"
                                  checked={npsSelectedEmployeeIds.includes(emp.id)}
                                  onChange={() => toggleNpsEmployeeSelection(emp.id)}
                                  aria-label={`Select ${emp.name}`}
                                />
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{emp.name}</p>
                                <p className="text-xs text-gray-500">{emp.id}</p>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <Badge className={
                                    emp.nps.enrollmentStatus === 'Enrolled'
                                      ? 'bg-green-100 text-green-700'
                                      : emp.nps.enrollmentStatus === 'Invitation sent'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'bg-yellow-100 text-yellow-700'
                                  }>
                                    {emp.nps.enrollmentStatus}
                                  </Badge>
                                  {isRecentlyInvitedToNps(emp.id) && (
                                    <Badge className="bg-green-100 text-green-700 border-green-200">
                                      Sent
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                {emp.nps.contributionAmount > 0 ? `${formatCurrency(emp.nps.contributionAmount)}/month` : 'Not started'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{emp.nps.pran}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{emp.nps.payrollStatus}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <Button variant="outline" size="sm" onClick={() => openQuickNudge(emp)}>Remind</Button>
                                  <Button variant="outline" size="sm" onClick={() => handleViewEmployee(emp)}>View</Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </div>
              )}

              {npsSection === 'operations' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  <Card className="p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Policy</h3>
                        <p className="text-xs text-gray-500 mt-1">Contribution limits and employer rules</p>
                      </div>
                      <Badge variant="secondary">Auto-saved</Badge>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-gray-700">Min contribution</label>
                        <select
                          value={npsPolicy.minEmployeeContribution}
                          onChange={(e) => updateNpsPolicy('minEmployeeContribution', Number(e.target.value))}
                          className="mt-1 w-full text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                        >
                          {[1000, 1500, 2000, 2500].map((value) => (
                            <option key={value} value={value}>{formatCurrency(value)}/month</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">Max contribution</label>
                        <select
                          value={npsPolicy.maxEmployeeContribution}
                          onChange={(e) => updateNpsPolicy('maxEmployeeContribution', Number(e.target.value))}
                          className="mt-1 w-full text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                        >
                          {[8000, 10000, 12000, 15000].map((value) => (
                            <option key={value} value={value}>{formatCurrency(value)}/month</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">Employer rate</label>
                        <select
                          value={npsPolicy.employerContributionRate}
                          onChange={(e) => updateNpsPolicy('employerContributionRate', Number(e.target.value))}
                          className="mt-1 w-full text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                        >
                          {[3, 4, 5, 6].map((value) => (
                            <option key={value} value={value}>{value}% of annual salary</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">Deduction day</label>
                        <select
                          value={npsPolicy.deductionDay}
                          onChange={(e) => updateNpsPolicy('deductionDay', e.target.value)}
                          className="mt-1 w-full text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                        >
                          <option value="25">25th of every month</option>
                          <option value="28">28th of every month</option>
                          <option value="30">30th of every month</option>
                        </select>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Payroll and challans</h3>
                        <p className="text-xs text-gray-500 mt-1">Monthly batches and reconciliation</p>
                      </div>
                      <RefreshCw className="w-5 h-5 text-gray-400" />
                    </div>
                    <div className="space-y-3">
                      {npsChallans.map((batch) => (
                        <div key={batch.id} className="rounded-xl border border-gray-200 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">{batch.month}</p>
                              <p className="text-xs text-gray-500">{batch.employees} employees</p>
                            </div>
                            <Badge variant="secondary">{batch.status}</Badge>
                          </div>
                          <div className="flex items-center justify-between mt-3">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(batch.amount)}</p>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => updateChallanStatus(batch.id, 'Uploaded')}>Upload</Button>
                              <Button size="sm" onClick={() => updateChallanStatus(batch.id, 'Reconciled')}>Reconcile</Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="p-5 xl:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Lifecycle queue</h3>
                        <p className="text-xs text-gray-500 mt-1">Joiners, exits, and PRAN-linking cases that need action</p>
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {npsPendingLifecycle.map((emp) => (
                        <div key={emp.id} className="rounded-xl border border-gray-200 p-4">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">{emp.name}</p>
                          <p className="text-xs text-gray-500 mt-1">{emp.id} • {emp.nps.lifecycleEvent}</p>
                          <p className="text-xs text-gray-500 mt-2">Status: {emp.nps.enrollmentStatus}</p>
                          <div className="flex gap-2 mt-3">
                            <Button size="sm" variant="outline" onClick={() => handleViewEmployee(emp)}>Open</Button>
                            <Button size="sm" onClick={() => resolveLifecycleEvent(emp.id)}>Resolve</Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {npsSection === 'providers' && (
                <Card className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Employee-facing NPS providers</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Employees can only choose from the NPS providers enabled here. Keep one default option for faster enrollment.
                      </p>
                    </div>
                    <Badge variant="secondary">{enabledNpsProvidersCount} enabled</Badge>
                  </div>

                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mt-5">
                    {npsProviderCatalog.map((provider) => {
                      const enabled = npsProviderConfig.enabledIds.includes(provider.id);
                      const isDefault = npsProviderConfig.defaultId === provider.id;

                      return (
                        <div
                          key={provider.id}
                          className={`rounded-2xl border p-5 ${
                            enabled ? "border-orange-200 bg-orange-50/60" : "border-gray-200 bg-white"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`rounded-xl p-3 ${enabled ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
                              <Wallet className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-base font-semibold text-gray-900">{provider.name}</p>
                                <Badge variant="secondary">{provider.model}</Badge>
                                {isDefault && <Badge className="bg-orange-100 text-orange-700 border-orange-200">Default</Badge>}
                              </div>
                              <p className="text-sm text-gray-600 mt-2">{provider.description}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-200">
                            <label className="flex items-center gap-2 text-sm text-gray-700">
                              <input
                                type="radio"
                                name="nps-provider-default"
                                checked={isDefault}
                                onChange={() => setDefaultProvider(provider.id, setNpsProviderConfig)}
                              />
                              Make default
                            </label>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={enabled}
                                onChange={() =>
                                  toggleProviderAvailability(provider.id, setNpsProviderConfig, defaultNpsProviderConfig.defaultId)
                                }
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-200 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
            </div>
          )}

          {(activeBenefitsSection === 'insurance' || activeBenefitsSection === 'investments') && (
            <div className="space-y-5">
              <div className="grid md:grid-cols-2 gap-5">
                {(activeBenefitsSection === 'insurance' ? benefitsByCategory.insurance : benefitsByCategory.investments).map((benefit) => (
                  <Card key={benefit.id} className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-semibold text-gray-900">{benefit.name}</h3>
                          <Badge variant="secondary">{benefit.category}</Badge>
                        </div>
                        <p className="text-sm text-gray-600 mt-2">{benefit.description}</p>
                        <p className="text-xs text-gray-500 mt-2">Eligibility: {benefit.eligibility}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={benefit.enabled}
                          onChange={() => toggleBenefit(benefit.id)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-200 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                      </label>
                    </div>
                    <div className="mt-5 rounded-xl bg-gray-50 p-4">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-gray-600">Utilization Rate</span>
                        <span className="font-semibold text-gray-900">{benefit.utilizationRate}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-gradient-to-r from-[hsl(var(--primary))] to-purple-700 h-2 rounded-full" style={{ width: `${benefit.utilizationRate}%` }} />
                      </div>
                      <p className="text-xs text-gray-500 mt-2">{benefit.totalUsers} employees using this benefit</p>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
        </>
      )}
      </div>

      {/* Employee Detail Page */}
      {activeTab === 'employees' && showEmployeeDetail && selectedEmployee && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-8">
          <div className="flex items-center justify-between">
            <Button variant="outline" onClick={() => setShowEmployeeDetail(false)}>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Employees
            </Button>
            <div className="flex gap-3">
              <Button variant="outline">Edit Employee</Button>
              <Button variant="outline" className="text-red-600">Deactivate</Button>
            </div>
          </div>

          {/* Employee Header Card */}
          <Card className="p-4 sm:p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-14 h-14 sm:w-20 sm:h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xl sm:text-2xl font-bold">
                  {selectedEmployee.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
                </div>
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white truncate">{selectedEmployee.name}</h1>
                  <p className="text-gray-500 mt-1 text-sm sm:text-base truncate">{selectedEmployee.id} • {selectedEmployee.department}</p>
                  <div className="mt-2">
                    <Badge className="bg-green-100 text-green-700">Active Employee</Badge>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Nudge (Top of employee page) */}
          <Card className="p-4 sm:p-6 border border-purple-200 bg-gradient-to-br from-purple-50 to-fuchsia-50">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-sm">
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold text-gray-900">Nudge {selectedEmployee.name.split(' ')[0]}</p>
                  <p className="text-xs text-gray-600">Send a targeted reminder with a quick call-to-action</p>
                </div>
              </div>

              {isSentRecentlyFor(selectedEmployee.id) && (
                <Badge className="bg-green-100 text-green-700 border-green-200 w-fit flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Sent
                </Badge>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-1">
                <label className="text-xs font-medium text-gray-700">Nudge type</label>
                <select
                  value={nudgeType}
                  onChange={(e) => setNudgeType(e.target.value as HRNudgeType)}
                  className="mt-1 w-full text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                >
                  {nudgeOptions.map((o) => (
                    <option key={o.type} value={o.type}>{o.title}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-medium text-gray-700">Message (optional)</label>
                <Input
                  value={nudgeNote}
                  onChange={(e) => setNudgeNote(e.target.value)}
                  placeholder="Leave blank to use the default message"
                  className="mt-1"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-end">
              <Button variant="outline" onClick={() => { setNudgeNote(''); setNudgeType('salary-account'); }}>
                Reset
              </Button>
              <Button
                onClick={() => handleSendNudge(selectedEmployee)}
                disabled={isSentRecentlyFor(selectedEmployee.id)}
              >
                {isSentRecentlyFor(selectedEmployee.id) ? 'Sent' : 'Send nudge'}
              </Button>
            </div>

            {isSentRecentlyFor(selectedEmployee.id) && (
              <p className="mt-3 text-xs text-green-700">Nudge sent. The employee will see it on their dashboard.</p>
            )}
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Left Column - Employee Info */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">

              {/* Basic Information */}
              <Card className="p-4 sm:p-6">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 uppercase tracking-wide">Basic Information</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Email</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium truncate">{selectedEmployee.email}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Phone</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.phone}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Department</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.department}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Location</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.location}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Joining Date</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.joiningDate}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Tenure</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.tenure} years</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Reporting Manager</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.reportingManager}</span>
                  </div>
                </div>
              </Card>

              {/* Financial Information */}
              <Card className="p-4 sm:p-6">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 uppercase tracking-wide">Financial Information</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Annual Salary</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">₹{(selectedEmployee.salary / 100000).toFixed(1)}L</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Financial Score</span>
                    <Badge className={selectedEmployee.score >= 80 ? 'bg-green-100 text-green-700' : selectedEmployee.score >= 60 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}>
                      {selectedEmployee.score}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Total Disbursed</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.totalDisbursed}</span>
                  </div>
                </div>
              </Card>

              {/* Active Products */}
              <Card className="p-4 sm:p-6">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 uppercase tracking-wide">Active Products ({selectedEmployee.products})</h3>
                <div className="space-y-2">
                  {selectedEmployee.activeProducts.map((product: string, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <span className="text-sm text-gray-900 dark:text-white">{product}</span>
                      <Badge variant="secondary" className="text-xs">Active</Badge>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Emergency Contact */}
              <Card className="p-4 sm:p-6">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 uppercase tracking-wide">Emergency Details</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Emergency Contact</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.emergencyContact}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-gray-500">Blood Group</span>
                    <span className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.bloodGroup}</span>
                  </div>
                </div>
              </Card>

            </div>

            {/* Right Column - Quick Stats & Activity */}
            <div className="space-y-4 sm:space-y-6">
              {/* Quick Stats */}
              <Card className="p-4 sm:p-6">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4 uppercase tracking-wide">Quick Stats</h3>
                <div className="space-y-5">
                  <div>
                    <p className="text-xs text-gray-500 mb-2">Financial Score</p>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${selectedEmployee.score >= 80 ? 'bg-green-500' : selectedEmployee.score >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${selectedEmployee.score}%` }}
                        />
                      </div>
                      <span className="text-lg font-bold text-gray-900 dark:text-white min-w-[2rem]">{selectedEmployee.score}</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Active Products</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{selectedEmployee.products}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Total Disbursed</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{selectedEmployee.totalDisbursed}</p>
                  </div>
                </div>
              </Card>

              {/* Activity */}
              <Card className="p-4 sm:p-6">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4 uppercase tracking-wide">Activity</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Last Login</p>
                    <p className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.lastLogin}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Tenure</p>
                    <p className="text-sm text-gray-900 dark:text-white font-medium">{selectedEmployee.tenure} years</p>
                  </div>
                </div>
              </Card>

              {/* Action Buttons */}
              <div className="space-y-3">
                <Button variant="outline" className="w-full">Download Report</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {npsCampaignOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setNpsCampaignOpen(false)} />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <Card className="w-full max-w-2xl p-5 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-gray-900">
                    {npsCampaignMode === 'invite' ? 'Invite employees to NPS' : 'Prepare NPS reminder'}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {npsCampaignMode === 'invite'
                      ? `${npsInviteTargets.length} of ${npsSelectedEmployeeIds.length} selected employee${npsSelectedEmployeeIds.length === 1 ? '' : 's'} will receive an invitation.`
                      : `${npsReminderTargets.length} of ${npsSelectedEmployeeIds.length} selected employee${npsSelectedEmployeeIds.length === 1 ? '' : 's'} will receive a reminder.`}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setNpsCampaignOpen(false)}>
                  Close
                </Button>
              </div>

              <div className="grid md:grid-cols-3 gap-3 mt-4">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Selected employees</p>
                  <p className="text-sm font-semibold text-gray-900 mt-1">{npsSelectedEmployeeIds.length}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Eligible for this action</p>
                  <p className="text-sm font-semibold text-gray-900 mt-1">
                    {npsCampaignMode === 'invite' ? npsInviteTargets.length : npsReminderTargets.length}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Skipped</p>
                  <p className="text-sm font-semibold text-gray-900 mt-1">
                    {npsCampaignMode === 'invite' ? npsInviteSkippedCount : npsReminderSkippedCount}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <label className="text-xs font-medium text-gray-700">
                  {npsCampaignMode === 'invite' ? 'Invitation message' : 'Reminder message'}
                </label>
                <textarea
                  value={npsCampaignMessage}
                  onChange={(e) => setNpsCampaignMessage(e.target.value)}
                  className="mt-1 w-full min-h-[110px] rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900"
                  placeholder={npsCampaignMode === 'invite' ? 'Add an invite message...' : 'Add a reminder message...'}
                />
              </div>

              <div className="mt-4">
                <p className="text-xs font-medium text-gray-700 mb-2">Preview targets</p>
                <div className="rounded-xl border border-gray-200 p-3 max-h-40 overflow-y-auto space-y-2">
                  {(npsCampaignMode === 'invite' ? npsInviteTargets : npsReminderTargets).slice(0, 8).map((emp) => (
                    <div key={emp.id} className="flex items-center justify-between text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{emp.name}</p>
                        <p className="text-xs text-gray-500">{emp.id} • {emp.department}</p>
                      </div>
                      <Badge variant="secondary">{emp.nps.enrollmentStatus}</Badge>
                    </div>
                  ))}
                  {(npsCampaignMode === 'invite' ? npsInviteTargets : npsReminderTargets).length === 0 && (
                    <p className="text-sm text-gray-500">No selected employees are eligible for this action.</p>
                  )}
                </div>
                {(npsCampaignMode === 'invite' ? npsInviteSkippedCount : npsReminderSkippedCount) > 0 && (
                  <p className="mt-2 text-xs text-amber-700">
                    Some selected employees will be skipped because they are not eligible for this action.
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <Button variant="outline" onClick={() => setNpsCampaignOpen(false)}>Cancel</Button>
                <Button
                  onClick={() => {
                    if (npsCampaignMode === 'invite') {
                      handleBulkInviteEmployeesToNps();
                    } else {
                      handleBulkNpsReminder();
                    }
                  }}
                  disabled={npsCampaignMode === 'invite' ? npsInviteTargets.length === 0 : npsReminderTargets.length === 0}
                >
                  {npsCampaignMode === 'invite' ? `Send ${npsInviteTargets.length} invites` : `Prepare ${npsReminderTargets.length} reminders`}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Quick Nudge Modal (from employee list) */}
      {quickNudgeOpen && quickNudgeEmployee && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => { setQuickNudgeOpen(false); setQuickNudgeEmployee(null); }}
          />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <Card className="w-full max-w-lg p-5 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-gray-900">Nudge {String(quickNudgeEmployee.name || '').split(' ')[0]}</p>
                    <p className="text-xs text-gray-600 truncate">{quickNudgeEmployee.id} • {quickNudgeEmployee.department}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setQuickNudgeOpen(false); setQuickNudgeEmployee(null); }}
                >
                  Close
                </Button>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-700">Nudge type</label>
                  <select
                    value={nudgeType}
                    onChange={(e) => setNudgeType(e.target.value as HRNudgeType)}
                    className="mt-1 w-full text-sm border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900"
                    disabled={isSentRecentlyFor(quickNudgeEmployee.id)}
                  >
                    {nudgeOptions.map((o) => (
                      <option key={o.type} value={o.type}>{o.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-700">Message (optional)</label>
                  <Input
                    value={nudgeNote}
                    onChange={(e) => setNudgeNote(e.target.value)}
                    placeholder="Leave blank to use the default message"
                    className="mt-1"
                    disabled={isSentRecentlyFor(quickNudgeEmployee.id)}
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => { setNudgeNote(''); }}
                  disabled={isSentRecentlyFor(quickNudgeEmployee.id)}
                >
                  Clear message
                </Button>
                <Button
                  onClick={() => {
                    handleSendNudge(quickNudgeEmployee);
                  }}
                  disabled={isSentRecentlyFor(quickNudgeEmployee.id)}
                >
                  {isSentRecentlyFor(quickNudgeEmployee.id) ? 'Sent' : 'Send nudge'}
                </Button>
              </div>

              {isSentRecentlyFor(quickNudgeEmployee.id) ? (
                <div className="mt-3 flex items-center gap-2 text-xs text-green-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Nudge sent. The employee will see it on their dashboard.</span>
                </div>
              ) : (
                <p className="mt-3 text-xs text-gray-500">
                  The employee will see this on their dashboard.
                </p>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* Removed Add Employee Modal per request */}
    </PageTransition>
  );
};
