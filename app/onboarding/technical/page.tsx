"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Shield, Check, Monitor, Server, Cloud, Loader2, ArrowRight, CheckCircle, AlertTriangle } from "lucide-react";

const ASSET_GROUPS = [
  {
    label: "Endpoint Assets",
    items: [
      { id: "windows", label: "Windows Workstations", detail: "328 endpoints discovered" },
      { id: "linux",   label: "Linux Servers",        detail: "14 servers connected" },
      { id: "mac",     label: "Mac Devices",          detail: "47 devices detected" },
      { id: "dc",      label: "Domain Controllers",   detail: "3 controllers linked" },
    ],
  },
  {
    label: "Security Infrastructure",
    items: [
      { id: "firewall", label: "Firewall / WAF",   detail: "Firewall logs streaming" },
      { id: "ids",      label: "IDS / IPS",        detail: "Intrusion rules loaded" },
      { id: "dns",      label: "DNS Logs",         detail: "DNS traffic captured" },
      { id: "ad",       label: "Active Directory", detail: "7,241 objects synced" },
    ],
  },
  {
    label: "Cloud Infrastructure",
    items: [
      { id: "aws",   label: "AWS EC2 / S3",     detail: "12 instances + 8 buckets found" },
      { id: "azure", label: "Azure VMs",        detail: "6 virtual machines discovered" },
      { id: "saas",  label: "Software Application", detail: "7 unmanaged apps detected" },
    ],
  },
];

function TechnicalOnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [caseContext, setCaseContext] = useState<{ id: string; company_name: string } | null>(null);

  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [deployingAsset, setDeployingAsset] = useState<string | null>(null);

  useEffect(() => {
    // 1. Fetch current case and verify user role
    const t = searchParams.get("tenant") || "";
    fetch(`/api/onboarding/case/current${t ? `?tenant=${t}` : ""}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          throw new Error(d.error || "Failed to load session context.");
        }
        if (!d.case) {
          throw new Error("No active onboarding case found.");
        }
        if (d.role !== "technical_contributor") {
          // If not teammate, redirect to dashboard or onboarding
          router.replace("/");
          return;
        }
        setCaseContext(d.case);

        // Fetch existing technical answers if any
        return fetch(`/api/onboarding/case/${d.case.id}/dashboard${t ? `?tenant=${t}` : ""}`);
      })
      .then((r) => r?.json())
      .then((dash) => {
        if (dash?.selectedAssets) {
          setSelectedAssets(dash.selectedAssets);
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setError(err.message || "Failed to authenticate session.");
        setLoading(false);
      });
  }, [router, searchParams]);

  const toggleAsset = (assetId: string) => {
    if (deployingAsset) return;

    const exists = selectedAssets.includes(assetId);
    if (!exists) {
      // Simulate connection delay for premium feel
      setDeployingAsset(assetId);
      setTimeout(() => {
        setSelectedAssets((prev) => [...prev, assetId]);
        setDeployingAsset(null);
      }, 1000);
    } else {
      setSelectedAssets((prev) => prev.filter((id) => id !== assetId));
    }
  };

  const handleSaveAndComplete = async () => {
    if (!caseContext) return;
    if (selectedAssets.length === 0) {
      setError("Please connect at least one asset to proceed.");
      return;
    }

    setError("");
    setSaving(true);

    try {
      const t = searchParams.get("tenant") || "";
      // 1. Save technical answers (selectedAssets)
      const resResp = await fetch(`/api/onboarding/case/${caseContext.id}/response${t ? `?tenant=${t}` : ""}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "technical",
          step_index: 2,
          field_id: "selectedAssets",
          value: selectedAssets,
        }),
      });
      const dataResp = await resResp.json();
      if (!resResp.ok) throw new Error(dataResp.error || "Failed to save connected assets.");

      // 2. Complete section
      const resComp = await fetch(`/api/onboarding/case/${caseContext.id}/complete-section${t ? `?tenant=${t}` : ""}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "technical" }),
      });
      const dataComp = await resComp.json();
      if (!resComp.ok) throw new Error(dataComp.error || "Failed to complete technical onboarding.");

      // Redirect teammate to dashboard
      router.push(`/dashboard${t ? `?tenant=${t}` : ""}`);
    } catch (err: any) {
      setError(err.message || "Something went wrong saving technical parameters.");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col text-white overflow-hidden relative">
      {/* Ambient background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-0 right-10 w-[300px] h-[300px] rounded-full bg-indigo-500/5 blur-[80px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-white/5 bg-[#080c14]/50 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-blue-400" />
          <span className="font-bold text-lg tracking-tight">COGNNA</span>
          {caseContext && (
            <span className="hidden sm:inline text-xs text-slate-500 bg-white/4 border border-white/8 rounded-full px-2.5 py-0.5 ml-2">
              Teammate Portal · {caseContext.company_name}
            </span>
          )}
        </div>
      </nav>

      {/* Page Content */}
      <main className="relative z-10 flex-1 overflow-y-auto py-12 px-6">
        <div className="max-w-3xl mx-auto">
          {error && (
            <div className="mb-6 flex gap-3 p-4 rounded-xl border bg-red-500/8 border-red-500/20 text-red-300 text-sm text-left">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-white mb-2">Connect Your Technical Assets</h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              As the invited technical teammate for <span className="text-white font-semibold">{caseContext?.company_name}</span>, please select and connect the assets currently deployed in your infrastructure to customize the security operations center dashboard.
            </p>
          </div>

          {/* Grid of Asset Groups */}
          <div className="space-y-6 mb-8">
            {ASSET_GROUPS.map((group) => (
              <div key={group.label} className="bg-white/2 border border-white/5 rounded-2xl p-5 backdrop-blur-sm">
                <h3 className="text-xs font-bold text-slate-500 tracking-wider uppercase mb-4">{group.label}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {group.items.map((item) => {
                    const isConnected = selectedAssets.includes(item.id);
                    const isDeploying = deployingAsset === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => toggleAsset(item.id)}
                        disabled={deployingAsset !== null && deployingAsset !== item.id}
                        className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 group cursor-pointer ${
                          isConnected
                            ? "border-blue-500/40 bg-blue-500/10 text-blue-300"
                            : "border-white/8 bg-white/3 hover:border-white/15 hover:bg-white/5 text-slate-300"
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          isConnected ? "bg-blue-500/20" : "bg-white/5 border border-white/10"
                        }`}>
                          {group.label.includes("Endpoint") ? (
                            <Monitor className="w-4 h-4" />
                          ) : group.label.includes("Security") ? (
                            <Server className="w-4 h-4" />
                          ) : (
                            <Cloud className="w-4 h-4" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors truncate">
                            {item.label}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">{item.detail}</p>
                        </div>
                        <div className="shrink-0 mt-0.5">
                          {isDeploying ? (
                            <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                          ) : isConnected ? (
                            <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 text-white" />
                            </div>
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-white/20" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Action CTA */}
          <div className="flex justify-between items-center bg-white/2 border border-white/5 rounded-2xl p-5 backdrop-blur-md">
            <div>
              <p className="text-xs text-slate-500">Connected Assets</p>
              <p className="text-lg font-bold text-white mt-0.5">
                {selectedAssets.length} of 11 assets linked
              </p>
            </div>
            <button
              onClick={handleSaveAndComplete}
              disabled={saving || selectedAssets.length === 0}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl px-8 py-3.5 font-semibold text-sm transition-all cursor-pointer shadow-lg shadow-blue-500/20"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving Parameters...
                </>
              ) : (
                <>
                  Complete Technical Onboarding
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-6 text-xs text-slate-600 border-t border-white/5">
        © {new Date().getFullYear()} COGNNA · Secure Partner Portal
      </footer>
    </div>
  );
}

export default function TechnicalOnboarding() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    }>
      <TechnicalOnboardingPage />
    </Suspense>
  );
}
