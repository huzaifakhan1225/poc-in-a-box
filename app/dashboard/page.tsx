"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, AlertTriangle, Users, Monitor, TrendingDown, ChevronRight,
  X, Play, CheckCircle, Clock, Activity, FileCheck, Zap, BarChart3,
  ExternalLink, LogOut,
} from "lucide-react";
import {
  getSandboxData, type SandboxProfile, type Incident, type ComplianceControl,
} from "@/lib/sandbox-data";
import Stage6Dashboard from "@/app/onboarding/amplitude/Stage6Dashboard";
import type { DashboardConfig, ConversionModalConfig } from "@/lib/config";

const ALL_TABS = [
  { id: "threats", label: "Threat Center", icon: AlertTriangle },
  { id: "compliance", label: "Compliance Center", icon: FileCheck },
  { id: "executive", label: "Executive View", icon: BarChart3 },
  { id: "automation", label: "Automation", icon: Zap },
];

const SEVERITY_COLORS = {
  Critical: "text-red-400 bg-red-500/10 border-red-500/20",
  High: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  Medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
};

const STATUS_COLORS = {
  Investigating: "text-red-400",
  Triaged: "text-orange-400",
  Contained: "text-green-400",
  Resolved: "text-blue-400",
};

const COMPLIANCE_COLORS = {
  Compliant: "text-green-400 bg-green-500/10",
  Partial: "text-yellow-400 bg-yellow-500/10",
  "Non-Compliant": "text-red-400 bg-red-500/10",
};

const DEFAULT_DASHBOARD_CONFIG: DashboardConfig = {
  tabs: ALL_TABS.map((t) => ({ id: t.id, label: t.label, enabled: true })),
  showWelcomeBanner: true,
  showMetricCards: true,
  actionsBeforeModal: 2,
  secondsBeforeModal: 60,
};

const DEFAULT_MODAL: ConversionModalConfig = {
  title: "Ready to see this with your real environment?",
  subtitle: "Connect your actual systems and get a live security posture assessment — not a sandbox, your real data.",
  features: ["M365 / Azure AD integration", "AWS / GCP cloud visibility", "NCA & SAMA compliance mapping", "Live AI threat correlation"],
  primaryCta: "Connect My Systems",
  secondaryCta: "Book Expert Walkthrough",
  footerNote: "Takes under 5 minutes · No agents required",
};

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<SandboxProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [templateType, setTemplateType] = useState<string>("");
  const [amplitudeProgress, setAmplitudeProgress] = useState<any>(null);
  const [dashboardCfg, setDashboardCfg] = useState<DashboardConfig>(DEFAULT_DASHBOARD_CONFIG);
  const [modalCfg, setModalCfg] = useState<ConversionModalConfig>(DEFAULT_MODAL);
  const [activeTab, setActiveTab] = useState<string>("threats");
  const [actionsCount, setActionsCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [expandedIncident, setExpandedIncident] = useState<string | null>(null);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);
  const [simulatedIds, setSimulatedIds] = useState<Set<string>>(new Set());
  const [runningPlaybook, setRunningPlaybook] = useState<string | null>(null);
  const [completedPlaybooks, setCompletedPlaybooks] = useState<Set<string>>(new Set());
  const [playbookStep, setPlaybookStep] = useState(0);

  // Onboarding case-scoped states
  const [caseId, setCaseId] = useState<string | null>(null);
  const [technicalStatus, setTechnicalStatus] = useState<string | null>(null);
  const [teammateEmail, setTeammateEmail] = useState<string | null>(null);
  const [resendingInvite, setResendingInvite] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const tenantQuery = () => {
    if (typeof window === "undefined") return "";
    const tenant =
      new URLSearchParams(window.location.search).get("tenant") ||
      localStorage.getItem("cognna_tenant") ||
      "";
    return tenant ? `?tenant=${encodeURIComponent(tenant)}` : "";
  };

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/config${tenantQuery()}`)
      .then((r) => r.json())
      .then((cfg) => {
        if (cancelled) return;
        if (cfg.dashboardConfig) {
          setDashboardCfg({ ...DEFAULT_DASHBOARD_CONFIG, ...cfg.dashboardConfig, tabs: cfg.dashboardConfig.tabs || DEFAULT_DASHBOARD_CONFIG.tabs });
          // Set active tab to first enabled tab
          const firstEnabled = (cfg.dashboardConfig.tabs || DEFAULT_DASHBOARD_CONFIG.tabs).find((t: { enabled: boolean; id: string }) => t.enabled);
          if (firstEnabled) setActiveTab(firstEnabled.id);
        }
        if (cfg.conversionModal) setModalCfg({ ...DEFAULT_MODAL, ...cfg.conversionModal, features: cfg.conversionModal.features || DEFAULT_MODAL.features });
      })
      .catch(() => {});

    const loadProfile = async () => {
      const stored = typeof window !== "undefined" ? localStorage.getItem("cognna_profile") : null;
      if (stored) {
        if (!cancelled) {
          setProfile(JSON.parse(stored) as SandboxProfile);
        }
      }

      try {
        // Try active case first
        const caseRes = await fetch(`/api/onboarding/case/current${tenantQuery()}`);
        const caseData = await caseRes.json();

        if (caseData?.case) {
          const dashRes = await fetch(`/api/onboarding/case/${caseData.case.id}/dashboard${tenantQuery()}`);
          const dashData = await dashRes.json();

          if (dashData?.profile) {
            if (typeof window !== "undefined") {
              localStorage.setItem("cognna_profile", JSON.stringify(dashData.profile));
              localStorage.setItem("cognna_email", dashData.profile.email);
            }
            if (!cancelled) {
              setProfile(dashData.profile);
              setCaseId(caseData.case.id);
              setTechnicalStatus(dashData.technicalStatus);
              setTeammateEmail(dashData.teammateEmail);
              setTemplateType("amplitude"); // amplitude flow is standard for case-scoped onboarding
              setAmplitudeProgress(dashData.amplitudeProgress);
              setProfileLoading(false);
            }
            return;
          }
        }

        // Fallback to legacy session profile loading
        const res = await fetch(`/api/user/session${tenantQuery()}`);
        if (!res.ok) {
          throw new Error("Failed to restore session profile");
        }

        const data = await res.json();
        if (!data.profile) {
          router.replace(`/onboarding${tenantQuery()}`);
          return;
        }

        if (typeof window !== "undefined") {
          localStorage.setItem("cognna_profile", JSON.stringify(data.profile));
          localStorage.setItem("cognna_email", data.profile.email);
        }

        if (!cancelled) {
          setProfile(data.profile as SandboxProfile);
          setTemplateType(data.templateType || "custom");
          setAmplitudeProgress(data.amplitudeProgress || null);
          setProfileLoading(false);
        }
      } catch (err) {
        console.error("loadProfile error:", err);
        router.replace(`/onboarding${tenantQuery()}`);
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const triggerModal = useCallback(() => {
    if (!showModal) setShowModal(true);
  }, [showModal]);

  useEffect(() => {
    if (actionsCount >= dashboardCfg.actionsBeforeModal) triggerModal();
  }, [actionsCount, dashboardCfg.actionsBeforeModal, triggerModal]);

  useEffect(() => {
    const timer = setTimeout(triggerModal, dashboardCfg.secondsBeforeModal * 1000);
    return () => clearTimeout(timer);
  }, [dashboardCfg.secondsBeforeModal, triggerModal]);

  const recordAction = () => setActionsCount((c) => c + 1);

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    if (typeof window !== "undefined") {
      localStorage.removeItem("cognna_email");
      localStorage.removeItem("cognna_profile");
      localStorage.removeItem("cognna_tenant");
    }
    router.replace("/");
  };

  const handleInvestigate = (incidentId: string) => {
    if (simulatedIds.has(incidentId) || simulatingId) return;
    setSimulatingId(incidentId);
    recordAction();
    setTimeout(() => {
      setSimulatingId(null);
      setSimulatedIds((prev) => new Set(prev).add(incidentId));
    }, 2800);
  };

  const handleRunPlaybook = (playbookId: string, steps: string[]) => {
    if (completedPlaybooks.has(playbookId) || runningPlaybook) return;
    setRunningPlaybook(playbookId);
    setPlaybookStep(0);
    recordAction();
    let step = 0;
    const advance = () => {
      step++;
      setPlaybookStep(step);
      if (step < steps.length) setTimeout(advance, 900);
      else setTimeout(() => { setRunningPlaybook(null); setCompletedPlaybooks((prev) => new Set(prev).add(playbookId)); setPlaybookStep(0); }, 600);
    };
    setTimeout(advance, 900);
  };

  if (profileLoading || !profile) {
    return (
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
      </div>
    );
  }

  const data = getSandboxData(profile);

  if (templateType === "amplitude") {
    const answers = amplitudeProgress?.answers || {};
    const selectedAssets = amplitudeProgress?.selectedAssets || [];
    return (
      <Stage6Dashboard
        title={answers.title || profile.persona || "Security Leader"}
        industry={answers.industry || profile.industry || "Technology"}
        orgName={data?.companyName || "Your Organization"}
        userEmail={profile.email}
        assetCount={selectedAssets.length || 328}
        assets={selectedAssets}
        caseId={caseId ?? undefined}
      />
    );
  }

  const enabledTabs = ALL_TABS
    .map((t) => {
      const cfgTab = dashboardCfg.tabs.find((c) => c.id === t.id);
      return cfgTab?.enabled ? { ...t, label: cfgTab.label } : null;
    })
    .filter(Boolean) as typeof ALL_TABS;

  const metrics = [
    { label: "Endpoints", value: data.endpoints.toLocaleString(), icon: Monitor, change: "+12 this week", color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: "Users", value: data.users.toLocaleString(), icon: Users, change: "Active accounts", color: "text-purple-400", bg: "bg-purple-500/10" },
    { label: "Active Alerts", value: data.alerts.toString(), icon: AlertTriangle, change: `${data.threatLevel} threat level`, color: "text-orange-400", bg: "bg-orange-500/10" },
    { label: "Compliance Score", value: `${data.complianceScore}%`, icon: Shield, change: "NCA / SAMA", color: "text-green-400", bg: "bg-green-500/10" },
  ];

  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col">
      {/* Top nav */}
      <header className="flex items-center justify-between px-6 py-3.5 border-b border-white/5 bg-[#080c14]/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-[var(--primary-light)]" />
          <span className="font-bold text-base text-white tracking-tight">COGNNA</span>
          <span className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 bg-white/4 border border-white/8 rounded-full px-2.5 py-0.5 ml-1">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            {data.companyName} · Sandbox
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
            <Activity className="w-3.5 h-3.5 text-green-400" />
            Live · {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-white/20 hover:bg-white/8 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {/* Welcome banner */}
          {dashboardCfg.showWelcomeBanner && (
            <div
              className="mb-6 border rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4"
              style={{
                background: `linear-gradient(to right, var(--primary)22, var(--primary)10, transparent)`,
                borderColor: "var(--primary)33",
              }}
            >
              <div>
                <p className="text-xs text-[var(--primary-light)] font-medium mb-0.5">
                  Personalized for {profile.persona || "you"}
                </p>
                <h1 className="text-lg sm:text-xl font-bold text-white leading-tight">
                  {data.companyName} Security Operations Center
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  Showing data relevant to: <span className="text-slate-300">{profile.mainChallenge || "your challenge"}</span>
                </p>
              </div>
              <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                data.threatLevel === "Critical" ? "border-red-500/30 bg-red-500/10 text-red-400"
                  : data.threatLevel === "High" ? "border-orange-500/30 bg-orange-500/10 text-orange-400"
                  : "border-yellow-500/30 bg-yellow-500/10 text-yellow-400"
              }`}>
                <span className="inline-block w-2 h-2 rounded-full bg-current animate-pulse" />
                {data.threatLevel} Risk
              </div>
            </div>
          )}

          {/* Shared Onboarding Case - Technical Status Badge */}
          {caseId && teammateEmail && (
            <div className={`mb-6 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm transition-all ${
              technicalStatus === "completed"
                ? "bg-green-500/5 border-green-500/20 text-green-300"
                : "bg-amber-500/5 border-amber-500/20 text-amber-300"
            }`}>
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  technicalStatus === "completed" ? "bg-green-500/10 text-green-400" : "bg-amber-500/10 text-amber-400 animate-pulse"
                }`}>
                  <Shield className="w-4.5 h-4.5" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-white">
                    {technicalStatus === "completed"
                      ? "Technical Inputs Verified"
                      : "Technical Onboarding Pending"}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    {technicalStatus === "completed"
                      ? `Your technical teammate (${teammateEmail}) completed the infrastructure parameters. The dashboard is populated with live assets.`
                      : `Technical onboarding delegated to ${teammateEmail}. Dashboard is active using safe mock defaults until completed.`}
                  </p>
                </div>
              </div>
              {technicalStatus !== "completed" && (
                <button
                  onClick={async () => {
                    setResendingInvite(true);
                    try {
                      const res = await fetch("/api/onboarding/case/invite", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email: teammateEmail }),
                      });
                      if (res.ok) {
                        setResendSuccess(true);
                        setTimeout(() => setResendSuccess(false), 3000);
                      }
                    } catch {}
                    setResendingInvite(false);
                  }}
                  disabled={resendingInvite}
                  className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/8 text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap align-self-start sm:align-self-center disabled:opacity-50 shrink-0"
                >
                  {resendingInvite ? "Resending..." : resendSuccess ? "Invite Resent!" : "Resend Invite"}
                </button>
              )}
            </div>
          )}

          {/* Metric cards */}
          {dashboardCfg.showMetricCards && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
              {metrics.map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.label} className="bg-white/3 border border-white/7 rounded-2xl p-4 hover:border-white/12 transition-all">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs text-slate-500 font-medium">{m.label}</span>
                      <div className={`w-7 h-7 rounded-lg ${m.bg} flex items-center justify-center`}>
                        <Icon className={`w-3.5 h-3.5 ${m.color}`} />
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-white mb-1">{m.value}</div>
                    <div className="text-xs text-slate-500">{m.change}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tabs */}
          {enabledTabs.length > 0 && (
            <>
              <div className="flex gap-1 bg-white/3 border border-white/7 rounded-xl p-1 mb-5 overflow-x-auto">
                {enabledTabs.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-1 justify-center ${
                      activeTab === id ? "bg-white/8 text-white shadow-sm" : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">{label}</span>
                    <span className="sm:hidden">{label.split(" ")[0]}</span>
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  {activeTab === "threats" && (
                    <ThreatCenter
                      incidents={data.incidents}
                      expandedIncident={expandedIncident}
                      setExpandedIncident={setExpandedIncident}
                      simulatingId={simulatingId}
                      simulatedIds={simulatedIds}
                      onInvestigate={handleInvestigate}
                    />
                  )}
                  {activeTab === "compliance" && (
                    <ComplianceCenter controls={data.controls} complianceScore={data.complianceScore} />
                  )}
                  {activeTab === "executive" && <ExecutiveView data={data} />}
                  {activeTab === "automation" && (
                    <AutomationTab
                      playbooks={data.automationPlaybooks}
                      runningPlaybook={runningPlaybook}
                      completedPlaybooks={completedPlaybooks}
                      playbookStep={playbookStep}
                      onRun={handleRunPlaybook}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <ConversionModal config={modalCfg} onClose={() => setShowModal(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── THREAT CENTER ─── */
function ThreatCenter({
  incidents, expandedIncident, setExpandedIncident, simulatingId, simulatedIds, onInvestigate,
}: {
  incidents: Incident[];
  expandedIncident: string | null;
  setExpandedIncident: (id: string | null) => void;
  simulatingId: string | null;
  simulatedIds: Set<string>;
  onInvestigate: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-base font-semibold text-white">AI-Correlated Incidents</h2>
        <span className="text-xs text-slate-500">Showing {incidents.length} active</span>
      </div>
      {incidents.map((incident) => {
        const isExpanded = expandedIncident === incident.id;
        const isSimulating = simulatingId === incident.id;
        const isContained = simulatedIds.has(incident.id);
        return (
          <div key={incident.id} className="bg-white/3 border border-white/7 rounded-2xl overflow-hidden hover:border-white/12 transition-all">
            <button onClick={() => setExpandedIncident(isExpanded ? null : incident.id)} className="w-full text-left p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${SEVERITY_COLORS[incident.severity]}`}>
                      {incident.severity}
                    </span>
                    <span className={`text-xs font-medium ${STATUS_COLORS[isContained ? "Contained" : incident.status]}`}>
                      {isContained ? "Contained" : incident.status}
                    </span>
                    <span className="text-xs text-slate-600">{incident.time}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100 leading-tight">{incident.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{incident.mitre}</p>
                </div>
                <ChevronRight className={`w-4 h-4 text-slate-600 shrink-0 transition-transform mt-1 ${isExpanded ? "rotate-90" : ""}`} />
              </div>
            </button>
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 sm:px-5 pb-4 sm:pb-5 border-t border-white/5 pt-4">
                    <p className="text-sm text-slate-400 mb-4 leading-relaxed">{incident.description}</p>
                    <div className="mb-4">
                      <p className="text-xs text-slate-500 mb-2 font-medium">Affected Assets</p>
                      <div className="flex flex-wrap gap-2">
                        {incident.affectedAssets.map((asset) => (
                          <span key={asset} className="text-xs bg-white/5 border border-white/10 text-slate-300 rounded-lg px-2.5 py-1">{asset}</span>
                        ))}
                      </div>
                    </div>
                    {isContained ? (
                      <div className="flex items-center gap-2 text-sm text-green-400 font-medium">
                        <CheckCircle className="w-4 h-4" /> Incident contained successfully
                      </div>
                    ) : (
                      <button
                        onClick={() => onInvestigate(incident.id)}
                        disabled={!!simulatingId}
                        className="flex items-center gap-2 bg-[var(--primary)] hover:bg-[var(--primary-mid)] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl px-4 py-2.5 text-sm font-semibold transition-all"
                      >
                        {isSimulating ? (
                          <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Investigating...</>
                        ) : (
                          <><Play className="w-3.5 h-3.5" />Investigate Incident</>
                        )}
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

/* ─── COMPLIANCE CENTER ─── */
function ComplianceCenter({ controls, complianceScore }: { controls: ComplianceControl[]; complianceScore: number }) {
  const compliant = controls.filter((c) => c.status === "Compliant").length;
  const partial = controls.filter((c) => c.status === "Partial").length;
  const nonCompliant = controls.filter((c) => c.status === "Non-Compliant").length;
  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        {[
          { label: "Compliant", count: compliant, color: "text-green-400 bg-green-500/10 border-green-500/20" },
          { label: "Partial", count: partial, color: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20" },
          { label: "Non-Compliant", count: nonCompliant, color: "text-red-400 bg-red-500/10 border-red-500/20" },
        ].map(({ label, count, color }) => (
          <div key={label} className={`border rounded-2xl p-4 ${color}`}>
            <div className="text-2xl font-bold mb-1">{count}</div>
            <div className="text-xs font-medium">{label}</div>
          </div>
        ))}
      </div>
      <div className="bg-white/3 border border-white/7 rounded-2xl p-4 sm:p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-white">Overall Score</span>
          <span className="text-2xl font-bold text-white">{complianceScore}%</span>
        </div>
        <div className="h-2.5 bg-white/8 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(to right, var(--primary), var(--secondary))` }}
            initial={{ width: 0 }}
            animate={{ width: `${complianceScore}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        <p className="text-xs text-slate-500 mt-2">NCA Essential Cybersecurity Controls · SAMA CSF</p>
      </div>
      <div className="space-y-2.5">
        {controls.map((control) => (
          <div key={control.id} className="bg-white/3 border border-white/7 rounded-xl p-3.5 sm:p-4 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono text-slate-500">{control.id}</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${COMPLIANCE_COLORS[control.status]}`}>{control.status}</span>
              </div>
              <p className="text-sm text-slate-200 font-medium">{control.name}</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-lg font-bold text-white">{control.score}%</div>
              <div className="w-24 h-1.5 bg-white/8 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full ${control.score >= 80 ? "bg-green-500" : control.score >= 50 ? "bg-yellow-500" : "bg-red-500"}`}
                  style={{ width: `${control.score}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── EXECUTIVE VIEW ─── */
function ExecutiveView({ data }: { data: ReturnType<typeof getSandboxData> }) {
  const bars = [65, 48, 72, 55, 80, 61, 74];
  const months = ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Risk Score", value: `${data.riskScore}%`, icon: TrendingDown, color: "text-red-400", desc: "Current exposure" },
          { label: "MTTR", value: data.mttr, icon: Clock, color: "text-blue-400", desc: "Mean time to respond" },
          { label: "Security Posture", value: `${data.complianceScore}%`, icon: Shield, color: "text-green-400", desc: "Overall score" },
        ].map(({ label, value, icon: Icon, color, desc }) => (
          <div key={label} className="bg-white/3 border border-white/7 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-500 font-medium">{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className={`text-3xl font-bold mb-1 ${color}`}>{value}</div>
            <div className="text-xs text-slate-500">{desc}</div>
          </div>
        ))}
      </div>
      <div className="bg-white/3 border border-white/7 rounded-2xl p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-white mb-5">Compliance Trend — Last 7 Months</h3>
        <div className="flex items-end gap-2 h-32">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${h}%` }}
                transition={{ duration: 0.6, delay: i * 0.07, ease: "easeOut" }}
                className="w-full rounded-t-md"
                style={{
                  backgroundColor: i === bars.length - 1 ? "var(--primary)" : "var(--primary)55",
                  maxHeight: "100%",
                }}
              />
              <span className="text-xs text-slate-600">{months[i]}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white/3 border border-white/7 rounded-2xl p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Executive Summary</h3>
        <div className="space-y-3 text-sm text-slate-400 leading-relaxed">
          <p>
            <span className="text-slate-200 font-medium">{data.companyName}</span> currently operates at{" "}
            <span className="text-yellow-400 font-medium">{data.complianceScore}% compliance</span> against NCA and SAMA frameworks,
            with <span className="text-red-400 font-medium">{data.alerts} active alerts</span> requiring attention.
          </p>
          <p>
            Mean time to respond (MTTR) stands at <span className="text-blue-400 font-medium">{data.mttr}</span>.
            AI correlation has reduced false positive rates by <span className="text-green-400 font-medium">67%</span> compared to baseline.
          </p>
          <p>
            Primary risk area: <span className="text-orange-400 font-medium">{data.mainChallenge}</span>.
            Recommended priority: close {data.controls.filter((c) => c.status === "Non-Compliant").length} non-compliant controls.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── AUTOMATION TAB ─── */
function AutomationTab({
  playbooks, runningPlaybook, completedPlaybooks, playbookStep, onRun,
}: {
  playbooks: ReturnType<typeof getSandboxData>["automationPlaybooks"];
  runningPlaybook: string | null;
  completedPlaybooks: Set<string>;
  playbookStep: number;
  onRun: (id: string, steps: string[]) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-base font-semibold text-white">Containment Playbooks</h2>
        <span className="text-xs text-slate-500">{playbooks.length} playbooks ready</span>
      </div>
      {playbooks.map((pb) => {
        const isRunning = runningPlaybook === pb.id;
        const isDone = completedPlaybooks.has(pb.id);
        return (
          <div key={pb.id} className="bg-white/3 border border-white/7 rounded-2xl p-4 sm:p-5 hover:border-white/12 transition-all">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono text-slate-500">{pb.id}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isDone ? "text-green-400 bg-green-500/10" : isRunning ? "text-blue-400 bg-blue-500/10" : "text-slate-400 bg-white/5"}`}>
                    {isDone ? "Completed" : isRunning ? "Running" : pb.status}
                  </span>
                  <span className="text-xs text-slate-600 flex items-center gap-1">
                    <Clock className="w-3 h-3" />{pb.estimatedTime}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100">{pb.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{pb.description}</p>
              </div>
              {!isRunning && !isDone && (
                <button
                  onClick={() => onRun(pb.id, pb.steps)}
                  disabled={!!runningPlaybook}
                  className="flex items-center gap-2 bg-[var(--primary)] hover:bg-[var(--primary-mid)] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0"
                >
                  <Zap className="w-3.5 h-3.5" />Simulate
                </button>
              )}
              {isDone && (
                <div className="flex items-center gap-1.5 text-xs text-green-400 font-medium shrink-0">
                  <CheckCircle className="w-4 h-4" />Done
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5 mt-3">
              {pb.steps.map((step, idx) => {
                const done = isDone || (isRunning && idx < playbookStep);
                const active = isRunning && idx === playbookStep;
                return (
                  <div
                    key={idx}
                    className={`relative flex items-center gap-1.5 text-xs rounded-lg px-2.5 py-2 transition-all ${done ? "bg-green-500/10 text-green-400" : active ? "bg-[var(--primary)]/15 text-[var(--primary-light)] ring-1 ring-[var(--primary)]/30" : "bg-white/3 text-slate-600"}`}
                  >
                    {done ? (
                      <CheckCircle className="w-3 h-3 shrink-0" />
                    ) : active ? (
                      <div className="w-3 h-3 border border-[var(--primary-light)] border-t-transparent rounded-full animate-spin shrink-0" />
                    ) : (
                      <div className="w-3 h-3 rounded-full border border-white/15 shrink-0" />
                    )}
                    <span className="leading-tight">{step}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── CONVERSION MODAL ─── */
function ConversionModal({ config, onClose }: { config: ConversionModalConfig; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 20 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0e1523] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative"
      >
        <button onClick={onClose} className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-300 transition-colors">
          <X className="w-4 h-4" />
        </button>
        <div className="text-center mb-6">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4 border"
            style={{ backgroundColor: "var(--primary)22", borderColor: "var(--primary)44" }}
          >
            <Shield className="w-7 h-7 text-[var(--primary-light)]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mb-2 tracking-tight">{config.title}</h2>
          <p className="text-slate-400 text-sm leading-relaxed">{config.subtitle}</p>
        </div>
        <div className="space-y-3 mb-6">
          {config.features.map((item) => (
            <div key={item} className="flex items-center gap-2.5 text-sm text-slate-300">
              <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
              {item}
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
          <button
            className="flex items-center justify-center gap-2 w-full text-white rounded-xl py-3 font-semibold text-sm transition-all"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <ExternalLink className="w-4 h-4" />
            {config.primaryCta}
          </button>
          <button className="flex items-center justify-center gap-2 w-full bg-white/5 hover:bg-white/8 border border-white/10 text-slate-200 rounded-xl py-3 font-semibold text-sm transition-all">
            {config.secondaryCta}
          </button>
        </div>
        <p className="text-center text-xs text-slate-600 mt-4">{config.footerNote}</p>
      </motion.div>
    </motion.div>
  );
}
