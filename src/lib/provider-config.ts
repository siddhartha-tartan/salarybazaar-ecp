export type ProviderConfig = {
  enabledIds: string[];
  defaultId: string;
};

export type SalaryProvider = {
  id: string;
  name: string;
  shortName: string;
  description: string;
  logoUrl?: string;
  selectionLabel: string;
  highlight: string;
  highlights: string[];
  branch: string;
  ifsc: string;
  upiHandle: string;
};

export type NpsProvider = {
  id: string;
  name: string;
  shortName: string;
  description: string;
  model: string;
  selectionLabel: string;
  highlight: string;
  highlights: string[];
};

export const SALARY_PROVIDER_CONFIG_KEY = "sb_salary_hr_providers_v1";
export const NPS_PROVIDER_CONFIG_KEY = "sb_nps_hr_providers_v1";
export const SALARY_ACCOUNT_PROFILE_KEY = "sb_salary_account_profile_v1";

const GITHUB_BANK_LOGO_BASE =
  "https://raw.githubusercontent.com/siddhartha-tartan/salarybazaar/main/logos/";

export const salaryProviderCatalog: SalaryProvider[] = [
  {
    id: "hdfc",
    name: "HDFC Bank",
    shortName: "HDFC",
    description: "Fast salary account onboarding with debit card, UPI, and payroll servicing.",
    logoUrl: `${GITHUB_BANK_LOGO_BASE}Bank%20Name%3DHDFC%20Bank.png`,
    selectionLabel: "Fast activation",
    highlight: "Fastest activation",
    highlights: ["Instant virtual debit card", "Strong payroll servicing", "Zero-balance salary mode"],
    branch: "MG Road, Bengaluru",
    ifsc: "HDFC0000240",
    upiHandle: "hdfcbank",
  },
  {
    id: "icici",
    name: "ICICI Bank",
    shortName: "ICICI",
    description: "Corporate salary account with instant activation and strong digital servicing.",
    logoUrl: `${GITHUB_BANK_LOGO_BASE}Bank%20Name%3DICICI%20Bank.png`,
    selectionLabel: "Digital setup",
    highlight: "Digital-first onboarding",
    highlights: ["Quick digital setup", "Wide branch network", "UPI and card ready"],
    branch: "Indiranagar, Bengaluru",
    ifsc: "ICIC0000451",
    upiHandle: "icici",
  },
  {
    id: "sbi",
    name: "State Bank of India",
    shortName: "SBI",
    description: "Salary account with wide branch coverage and dependable payroll servicing.",
    logoUrl: `${GITHUB_BANK_LOGO_BASE}Bank%20Name%3DState%20Bank%20of%20India.png`,
    selectionLabel: "Wide network",
    highlight: "Trusted nationwide coverage",
    highlights: ["Strong branch reach", "Reliable payroll servicing", "Familiar banking experience"],
    branch: "Residency Road, Bengaluru",
    ifsc: "SBIN0000456",
    upiHandle: "sbi",
  },
  {
    id: "kotak",
    name: "Kotak811",
    shortName: "Kotak811",
    description: "Digital-first salary account with onboarding support for new joiners.",
    logoUrl: `${GITHUB_BANK_LOGO_BASE}Bank%20Name%3DKotak%20Mahindra%20Bank.png`,
    selectionLabel: "New joiners",
    highlight: "Great for new joiners",
    highlights: ["Smooth onboarding support", "Clean digital experience", "Quick payroll mapping"],
    branch: "Whitefield, Bengaluru",
    ifsc: "KKBK0008061",
    upiHandle: "kotak",
  },
];

export const npsProviderCatalog: NpsProvider[] = [
  {
    id: "protean",
    name: "Protean eNPS",
    shortName: "Protean",
    description: "Digital NPS onboarding with online PRAN creation and contribution servicing.",
    model: "CRA-led onboarding",
    selectionLabel: "Self-serve setup",
    highlight: "Best for self-serve",
    highlights: ["Digital PRAN setup", "Direct online contribution support", "Familiar eNPS experience"],
  },
  {
    id: "kfintech",
    name: "KFintech NPS",
    shortName: "KFintech",
    description: "Assisted NPS onboarding and contribution support for employer-linked employees.",
    model: "Guided POP",
    selectionLabel: "Guided support",
    highlight: "Assisted servicing",
    highlights: ["Guided enrollment flow", "Employer-linked servicing", "Help with ongoing changes"],
  },
  {
    id: "hdfc-pension",
    name: "HDFC Pension",
    shortName: "HDFC Pension",
    description: "Corporate NPS channel with employer servicing and payroll support.",
    model: "Corporate POP",
    selectionLabel: "Payroll ready",
    highlight: "Payroll-friendly setup",
    highlights: ["Corporate servicing model", "Employer-friendly payroll support", "Strong channel assistance"],
  },
  {
    id: "sbi-pension",
    name: "SBI Pension",
    shortName: "SBI Pension",
    description: "Large-network NPS servicing with familiar retirement onboarding for employees.",
    model: "Bank-led POP",
    selectionLabel: "Wide coverage",
    highlight: "Trusted servicing",
    highlights: ["Broad servicing network", "Simple retirement onboarding", "Reliable contribution support"],
  },
];

export const defaultSalaryProviderConfig: ProviderConfig = {
  enabledIds: salaryProviderCatalog.map((provider) => provider.id),
  defaultId: salaryProviderCatalog[0].id,
};

export const defaultNpsProviderConfig: ProviderConfig = {
  enabledIds: npsProviderCatalog.map((provider) => provider.id),
  defaultId: npsProviderCatalog[3].id,
};

export const readStoredValue = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
};

export const getProviderById = <T extends { id: string }>(providers: T[], providerId?: string | null) =>
  providers.find((provider) => provider.id === providerId);

const sanitizeProviderConfig = <T extends { id: string }>(
  config: ProviderConfig,
  catalog: T[],
  fallback: ProviderConfig,
): ProviderConfig => {
  const validIds = new Set(catalog.map((provider) => provider.id));
  const enabledIds = (config.enabledIds || []).filter((id) => validIds.has(id));
  const safeEnabledIds = enabledIds.length > 0 ? enabledIds : fallback.enabledIds.filter((id) => validIds.has(id));
  const safeDefaultId = safeEnabledIds.includes(config.defaultId) ? config.defaultId : safeEnabledIds[0] || fallback.defaultId;

  return {
    enabledIds: safeEnabledIds,
    defaultId: safeDefaultId,
  };
};

export const readProviderConfig = <T extends { id: string }>(
  key: string,
  catalog: T[],
  fallback: ProviderConfig,
) => sanitizeProviderConfig(readStoredValue<ProviderConfig>(key, fallback), catalog, fallback);

export const getEnabledProviders = <T extends { id: string }>(providers: T[], config: ProviderConfig) => {
  const enabled = providers.filter((provider) => config.enabledIds.includes(provider.id));
  return enabled.length > 0 ? enabled : providers.filter((provider) => provider.id === config.defaultId);
};
