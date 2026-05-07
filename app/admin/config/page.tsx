"use client";

import { useEffect, useState, useCallback } from "react";
import { Check, Plus, Trash2, Palette, Route, LayoutDashboard, MessageSquare } from "lucide-react";

type TabId = "theme" | "journey" | "dashboard" | "content";

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "theme", label: "Theme", icon: Palette },
  { id: "journey", label: "User Journey", icon: Route },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "content", label: "Content", icon: MessageSquare },
];

interface ThemeConfig {
  primaryColor: string;
  primaryMidColor: string;
  primaryLightColor: string;
  secondaryColor: string;
}

interface DashboardTab {
  id: string;
  label: string;
  enabled: boolean;
}

interface DashboardConfig {
  tabs: DashboardTab[];
  showWelcomeBanner: boolean;
  showMetricCards: boolean;
  actionsBeforeModal: number;
  secondsBeforeModal: number;
}

interface UserJourneyConfig {
  showLoadingScreen: boolean;
  loadingDuration: number;
  skipOnboarding: boolean;
}

interface ConversionModalConfig {
  title: string;
  subtitle: string;
  features: string[];
  primaryCta: string;
  secondaryCta: string;
  footerNote: string;
}

function SaveButton({ onSave, saving, saved }: { onSave: () => void; saving: boolean; saved: boolean }) {
  return (
    <button
      onClick={onSave}
      disabled={saving}
      className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl px-5 py-2.5 text-sm font-semibold transition-all"
    >
      {saving ? (
        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      ) : saved ? (
        <Check className="w-3.5 h-3.5 text-green-300" />
      ) : (
        <Check className="w-3.5 h-3.5" />
      )}
      {saved ? "Saved!" : "Save Changes"}
    </button>
  );
}

function ColorField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-2">{label}</label>
      <div className="flex items-center gap-3">
        <div className="relative">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-10 h-10 rounded-lg border border-white/10 bg-transparent cursor-pointer p-0.5"
          />
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-36 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-blue-500/40"
          placeholder="#2563eb"
        />
        {hint && <span className="text-xs text-slate-600">{hint}</span>}
      </div>
    </div>
  );
}

export default function AdminConfigPage() {
  const [activeTab, setActiveTab] = useState<TabId>("theme");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<TabId | null>(null);

  const [theme, setTheme] = useState<ThemeConfig>({
    primaryColor: "#2563eb",
    primaryMidColor: "#3b82f6",
    primaryLightColor: "#60a5fa",
    secondaryColor: "#0ea5e9",
  });

  const [journey, setJourney] = useState<UserJourneyConfig>({
    showLoadingScreen: true,
    loadingDuration: 4800,
    skipOnboarding: false,
  });

  const [dashboardCfg, setDashboardCfg] = useState<DashboardConfig>({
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
  });

  const [modal, setModal] = useState<ConversionModalConfig>({
    title: "Ready to see this with your real environment?",
    subtitle: "Connect your actual systems and get a live security posture assessment — not a sandbox, your real data.",
    features: ["M365 / Azure AD integration", "AWS / GCP cloud visibility", "NCA & SAMA compliance mapping", "Live AI threat correlation"],
    primaryCta: "Connect My Systems",
    secondaryCta: "Book Expert Walkthrough",
    footerNote: "Takes under 5 minutes · No agents required",
  });

  const [loadingMessages, setLoadingMessages] = useState<string[]>([
    "Generating your environment...",
    "Importing threat intelligence...",
    "Mapping compliance controls...",
    "Correlating industry incidents...",
    "Finalizing your sandbox...",
  ]);

  const fetchConfig = useCallback(async () => {
    const res = await fetch("/api/admin/config");
    const data = await res.json();
    const cfg = data.config || {};
    if (cfg.theme) setTheme({ ...theme, ...cfg.theme });
    if (cfg.user_journey) setJourney({ ...journey, ...cfg.user_journey });
    if (cfg.dashboard_config) setDashboardCfg({ ...dashboardCfg, ...cfg.dashboard_config, tabs: cfg.dashboard_config.tabs || dashboardCfg.tabs });
    if (cfg.conversion_modal) setModal({ ...modal, ...cfg.conversion_modal, features: cfg.conversion_modal.features || modal.features });
    if (cfg.loading_messages) setLoadingMessages(cfg.loading_messages);
    setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { fetchConfig(); }, [fetchConfig]);

  const save = async (key: string, value: unknown, tab: TabId) => {
    setSaving(true);
    setSaved(null);
    try {
      await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      setSaved(tab);
      setTimeout(() => setSaved(null), 2000);
    } finally {
      setSaving(false);
    }
  };

  const updateTabLabel = (id: string, label: string) => {
    setDashboardCfg((d) => ({ ...d, tabs: d.tabs.map((t) => t.id === id ? { ...t, label } : t) }));
  };

  const updateTabEnabled = (id: string, enabled: boolean) => {
    setDashboardCfg((d) => ({ ...d, tabs: d.tabs.map((t) => t.id === id ? { ...t, enabled } : t) }));
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-3 text-slate-500">
        <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
        Loading config...
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white tracking-tight">App Configuration</h1>
        <p className="text-sm text-slate-500 mt-1">Customize every aspect of the end-user experience.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/3 border border-white/7 rounded-xl p-1 mb-8">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 flex-1 justify-center px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === id ? "bg-white/8 text-white" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* ── THEME ── */}
      {activeTab === "theme" && (
        <div className="space-y-6">
          <div className="bg-white/3 border border-white/7 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-white mb-1">Brand Colors</h2>
            <p className="text-xs text-slate-500 mb-6">
              These colors are applied across the entire application — buttons, accents, gradients, and glows.
            </p>
            <div className="space-y-5">
              <ColorField
                label="Primary Color"
                value={theme.primaryColor}
                onChange={(v) => setTheme({ ...theme, primaryColor: v })}
                hint="Main CTA buttons, progress bars"
              />
              <ColorField
                label="Primary Mid (Hover State)"
                value={theme.primaryMidColor}
                onChange={(v) => setTheme({ ...theme, primaryMidColor: v })}
                hint="Hover and active states"
              />
              <ColorField
                label="Primary Light (Accents)"
                value={theme.primaryLightColor}
                onChange={(v) => setTheme({ ...theme, primaryLightColor: v })}
                hint="Text accents, icons, labels"
              />
              <ColorField
                label="Secondary Color"
                value={theme.secondaryColor}
                onChange={(v) => setTheme({ ...theme, secondaryColor: v })}
                hint="Gradient end color"
              />
            </div>

            {/* Live preview */}
            <div className="mt-6 pt-6 border-t border-white/7">
              <p className="text-xs text-slate-500 mb-3">Preview</p>
              <div className="flex items-center gap-3 flex-wrap">
                <div
                  className="px-4 py-2 rounded-xl text-white text-sm font-semibold"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  Primary Button
                </div>
                <div
                  className="px-4 py-2 rounded-xl text-sm font-semibold"
                  style={{ backgroundColor: theme.primaryColor + "22", color: theme.primaryLightColor, border: `1px solid ${theme.primaryColor}44` }}
                >
                  Accent Badge
                </div>
                <div
                  className="h-2 w-32 rounded-full"
                  style={{ background: `linear-gradient(to right, ${theme.primaryColor}, ${theme.secondaryColor})` }}
                />
                <span style={{ color: theme.primaryLightColor }} className="text-sm font-medium">
                  Accent Text
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <SaveButton onSave={() => save("theme", theme, "theme")} saving={saving} saved={saved === "theme"} />
          </div>
        </div>
      )}

      {/* ── USER JOURNEY ── */}
      {activeTab === "journey" && (
        <div className="space-y-5">
          <div className="bg-white/3 border border-white/7 rounded-2xl p-6 space-y-5">
            <h2 className="text-sm font-semibold text-white mb-1">Onboarding Flow</h2>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm text-slate-200 font-medium">Skip onboarding entirely</p>
                <p className="text-xs text-slate-500 mt-0.5">Users go directly to the dashboard after email verification.</p>
              </div>
              <div
                onClick={() => setJourney({ ...journey, skipOnboarding: !journey.skipOnboarding })}
                className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${journey.skipOnboarding ? "bg-blue-600" : "bg-white/15"}`}
              >
                <div className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${journey.skipOnboarding ? "translate-x-5" : ""}`} />
              </div>
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm text-slate-200 font-medium">Show loading screen</p>
                <p className="text-xs text-slate-500 mt-0.5">Animated loading screen between onboarding and dashboard.</p>
              </div>
              <div
                onClick={() => setJourney({ ...journey, showLoadingScreen: !journey.showLoadingScreen })}
                className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${journey.showLoadingScreen ? "bg-blue-600" : "bg-white/15"}`}
              >
                <div className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${journey.showLoadingScreen ? "translate-x-5" : ""}`} />
              </div>
            </label>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-sm text-slate-200 font-medium">Loading duration</p>
                  <p className="text-xs text-slate-500">How long the loading screen shows (milliseconds).</p>
                </div>
                <span className="text-sm font-mono text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-lg">
                  {(journey.loadingDuration / 1000).toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={10000}
                step={500}
                value={journey.loadingDuration}
                onChange={(e) => setJourney({ ...journey, loadingDuration: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-xs text-slate-700 mt-1">
                <span>1s</span><span>10s</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <SaveButton onSave={() => save("user_journey", journey, "journey")} saving={saving} saved={saved === "journey"} />
          </div>
        </div>
      )}

      {/* ── DASHBOARD ── */}
      {activeTab === "dashboard" && (
        <div className="space-y-5">
          <div className="bg-white/3 border border-white/7 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-white mb-5">Dashboard Tabs</h2>
            <div className="space-y-3">
              {dashboardCfg.tabs.map((tab) => (
                <div key={tab.id} className="flex items-center gap-4 bg-white/3 border border-white/6 rounded-xl px-4 py-3">
                  <div
                    onClick={() => updateTabEnabled(tab.id, !tab.enabled)}
                    className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${tab.enabled ? "bg-blue-600" : "bg-white/15"}`}
                  >
                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${tab.enabled ? "translate-x-5" : ""}`} />
                  </div>
                  <span className="text-xs text-slate-500 font-mono w-20 shrink-0">{tab.id}</span>
                  <input
                    value={tab.label}
                    onChange={(e) => updateTabLabel(tab.id, e.target.value)}
                    className="flex-1 bg-transparent border-b border-white/10 text-slate-200 text-sm py-0.5 focus:outline-none focus:border-blue-500/40"
                    placeholder="Tab label"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white/3 border border-white/7 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-white mb-1">Layout Options</h2>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm text-slate-200 font-medium">Show welcome banner</p>
                <p className="text-xs text-slate-500">Company name & personalization banner at the top.</p>
              </div>
              <div
                onClick={() => setDashboardCfg({ ...dashboardCfg, showWelcomeBanner: !dashboardCfg.showWelcomeBanner })}
                className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${dashboardCfg.showWelcomeBanner ? "bg-blue-600" : "bg-white/15"}`}
              >
                <div className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${dashboardCfg.showWelcomeBanner ? "translate-x-5" : ""}`} />
              </div>
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm text-slate-200 font-medium">Show metric cards</p>
                <p className="text-xs text-slate-500">Endpoints, Users, Alerts, and Compliance score cards.</p>
              </div>
              <div
                onClick={() => setDashboardCfg({ ...dashboardCfg, showMetricCards: !dashboardCfg.showMetricCards })}
                className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${dashboardCfg.showMetricCards ? "bg-blue-600" : "bg-white/15"}`}
              >
                <div className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${dashboardCfg.showMetricCards ? "translate-x-5" : ""}`} />
              </div>
            </label>
          </div>

          <div className="bg-white/3 border border-white/7 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-white mb-1">Conversion Modal Trigger</h2>

            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-slate-200 font-medium">Show after N user actions</p>
                <span className="text-sm font-mono text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-lg">{dashboardCfg.actionsBeforeModal}</span>
              </div>
              <input
                type="range" min={1} max={10} step={1}
                value={dashboardCfg.actionsBeforeModal}
                onChange={(e) => setDashboardCfg({ ...dashboardCfg, actionsBeforeModal: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-slate-200 font-medium">Show after N seconds</p>
                <span className="text-sm font-mono text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-lg">{dashboardCfg.secondsBeforeModal}s</span>
              </div>
              <input
                type="range" min={10} max={300} step={5}
                value={dashboardCfg.secondsBeforeModal}
                onChange={(e) => setDashboardCfg({ ...dashboardCfg, secondsBeforeModal: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <SaveButton onSave={() => save("dashboard_config", dashboardCfg, "dashboard")} saving={saving} saved={saved === "dashboard"} />
          </div>
        </div>
      )}

      {/* ── CONTENT ── */}
      {activeTab === "content" && (
        <div className="space-y-5">
          {/* Loading messages */}
          <div className="bg-white/3 border border-white/7 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-white mb-1">Loading Screen Messages</h2>
            <p className="text-xs text-slate-500 mb-5">These messages rotate during the sandbox loading animation.</p>
            <div className="space-y-2 mb-3">
              {loadingMessages.map((msg, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs text-slate-700 font-mono w-4 shrink-0">{i + 1}</span>
                  <input
                    value={msg}
                    onChange={(e) => {
                      const next = [...loadingMessages];
                      next[i] = e.target.value;
                      setLoadingMessages(next);
                    }}
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500/40"
                  />
                  <button
                    onClick={() => setLoadingMessages(loadingMessages.filter((_, j) => j !== i))}
                    className="p-1.5 text-slate-600 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => setLoadingMessages([...loadingMessages, ""])}
              className="flex items-center gap-1.5 text-sm text-blue-400 hover:text-blue-300 transition-colors"
            >
              <Plus className="w-4 h-4" /> Add message
            </button>
          </div>

          {/* Conversion modal */}
          <div className="bg-white/3 border border-white/7 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-white mb-1">Conversion Modal</h2>
            <p className="text-xs text-slate-500 mb-2">The modal shown to convert sandbox users into real prospects.</p>

            <div>
              <label className="block text-xs text-slate-500 mb-1.5">Title</label>
              <input
                value={modal.title}
                onChange={(e) => setModal({ ...modal, title: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500/40"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1.5">Subtitle</label>
              <textarea
                value={modal.subtitle}
                onChange={(e) => setModal({ ...modal, subtitle: e.target.value })}
                rows={2}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500/40 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-2">Feature Bullets</label>
              <div className="space-y-2 mb-2">
                {modal.features.map((f, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      value={f}
                      onChange={(e) => {
                        const next = [...modal.features];
                        next[i] = e.target.value;
                        setModal({ ...modal, features: next });
                      }}
                      className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500/40"
                    />
                    <button
                      onClick={() => setModal({ ...modal, features: modal.features.filter((_, j) => j !== i) })}
                      className="p-1.5 text-slate-600 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setModal({ ...modal, features: [...modal.features, ""] })}
                className="flex items-center gap-1.5 text-sm text-blue-400 hover:text-blue-300 transition-colors"
              >
                <Plus className="w-4 h-4" /> Add feature
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1.5">Primary CTA</label>
                <input
                  value={modal.primaryCta}
                  onChange={(e) => setModal({ ...modal, primaryCta: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500/40"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5">Secondary CTA</label>
                <input
                  value={modal.secondaryCta}
                  onChange={(e) => setModal({ ...modal, secondaryCta: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1.5">Footer Note</label>
              <input
                value={modal.footerNote}
                onChange={(e) => setModal({ ...modal, footerNote: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500/40"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <SaveButton
              onSave={async () => {
                setSaving(true);
                setSaved(null);
                await Promise.all([
                  fetch("/api/admin/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: "loading_messages", value: loadingMessages }) }),
                  fetch("/api/admin/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: "conversion_modal", value: modal }) }),
                ]);
                setSaved("content");
                setSaving(false);
                setTimeout(() => setSaved(null), 2000);
              }}
              saving={saving}
              saved={saved === "content"}
            />
          </div>
        </div>
      )}
    </div>
  );
}
