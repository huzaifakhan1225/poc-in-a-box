import { supabase } from "@/lib/supabase";

export interface ThemeConfig {
  primaryColor: string;
  primaryMidColor: string;
  primaryLightColor: string;
  secondaryColor: string;
}

export interface DashboardTab {
  id: string;
  label: string;
  enabled: boolean;
}

export interface DashboardConfig {
  tabs: DashboardTab[];
  showWelcomeBanner: boolean;
  showMetricCards: boolean;
  actionsBeforeModal: number;
  secondsBeforeModal: number;
}

export interface UserJourneyConfig {
  showLoadingScreen: boolean;
  loadingDuration: number;
  skipOnboarding: boolean;
}

export interface ConversionModalConfig {
  title: string;
  subtitle: string;
  features: string[];
  primaryCta: string;
  secondaryCta: string;
  footerNote: string;
}

export interface AppConfig {
  theme: ThemeConfig;
  loadingMessages: string[];
  userJourney: UserJourneyConfig;
  dashboardConfig: DashboardConfig;
  conversionModal: ConversionModalConfig;
}

export const DEFAULT_CONFIG: AppConfig = {
  theme: {
    primaryColor: "#2563eb",
    primaryMidColor: "#3b82f6",
    primaryLightColor: "#60a5fa",
    secondaryColor: "#0ea5e9",
  },
  loadingMessages: [
    "Generating your environment...",
    "Importing threat intelligence...",
    "Mapping compliance controls...",
    "Correlating industry incidents...",
    "Finalizing your sandbox...",
  ],
  userJourney: {
    showLoadingScreen: true,
    loadingDuration: 4800,
    skipOnboarding: false,
  },
  dashboardConfig: {
    tabs: [
      { id: "threats", label: "Threat Center", enabled: true },
      { id: "compliance", label: "Compliance Center", enabled: true },
      { id: "executive", label: "Executive View", enabled: true },
      { id: "automation", label: "Automation", enabled: true },
    ],
    showWelcomeBanner: true,
    showMetricCards: true,
    actionsBeforeModal: 2,
    secondsBeforeModal: 60,
  },
  conversionModal: {
    title: "Ready to see this with your real environment?",
    subtitle:
      "Connect your actual systems and get a live security posture assessment — not a sandbox, your real data.",
    features: [
      "M365 / Azure AD integration",
      "AWS / GCP cloud visibility",
      "NCA & SAMA compliance mapping",
      "Live AI threat correlation",
    ],
    primaryCta: "Connect My Systems",
    secondaryCta: "Book Expert Walkthrough",
    footerNote: "Takes under 5 minutes · No agents required",
  },
};

export async function getAppConfig(tenantId?: string): Promise<AppConfig> {
  try {
    let query = supabase
      .from("app_config")
      .select("key, value");

    if (tenantId) query = query.eq("tenant_id", tenantId);

    const { data, error } = await query;

    if (error || !data || data.length === 0) return DEFAULT_CONFIG;

    const map = Object.fromEntries(data.map((row) => [row.key, row.value]));

    return {
      theme: { ...DEFAULT_CONFIG.theme, ...(map.theme || {}) },
      loadingMessages: map.loading_messages || DEFAULT_CONFIG.loadingMessages,
      userJourney: { ...DEFAULT_CONFIG.userJourney, ...(map.user_journey || {}) },
      dashboardConfig: {
        ...DEFAULT_CONFIG.dashboardConfig,
        ...(map.dashboard_config || {}),
        tabs:
          map.dashboard_config?.tabs ||
          DEFAULT_CONFIG.dashboardConfig.tabs,
      },
      conversionModal: {
        ...DEFAULT_CONFIG.conversionModal,
        ...(map.conversion_modal || {}),
        features:
          map.conversion_modal?.features ||
          DEFAULT_CONFIG.conversionModal.features,
      },
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}
