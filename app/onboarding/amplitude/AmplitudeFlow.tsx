"use client";

import { useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, Check, ChevronRight, AlertTriangle, ArrowRight,
  Monitor, Server, Activity, Layers, Zap, Loader2,
  Users, Mail, Link2, Copy, CheckCircle,
} from "lucide-react";
import InfraViz from "../InfraViz";
import AgentBadge from "@/components/AgentBadge";
import Stage6Dashboard from "./Stage6Dashboard";

interface Props {
  assignmentId: string;
  email: string;
  isPreview?: boolean;
  progress?: JourneyProgress[];
}

interface JourneyProgress {
  step_index: number;
  field_id: string;
  value: unknown;
  updated_at?: string;
}

interface AnswersState {
  industry: string;
  orgSize: string;
  title: string;
  mainGoal: string[];
}

interface AmplitudeProgressValue {
  stageIndex?: number;
  answers?: Partial<AnswersState>;
  selectedAssets?: string[];
  showDebrief?: boolean;
}

const AMPLITUDE_PROGRESS_FIELD = "amplitude_progress";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readAmplitudeProgress(progress: JourneyProgress[] = []): AmplitudeProgressValue | null {
  const saved = progress.find((entry) => entry.field_id === AMPLITUDE_PROGRESS_FIELD);
  if (!saved || !isRecord(saved.value)) return null;
  return saved.value as AmplitudeProgressValue;
}

function normalizeAnswers(saved?: Partial<AnswersState>): AnswersState {
  return {
    industry: typeof saved?.industry === "string" ? saved.industry : "",
    orgSize: typeof saved?.orgSize === "string" ? saved.orgSize : "",
    title: typeof saved?.title === "string" ? saved.title : "",
    mainGoal: Array.isArray(saved?.mainGoal) ? saved.mainGoal.filter((v): v is string => typeof v === "string") : [],
  };
}

function normalizeStageIndex(stageIndex: unknown): number {
  if (typeof stageIndex !== "number" || !Number.isInteger(stageIndex)) return -2;
  return Math.min(Math.max(stageIndex, -1), 5);
}

const STAGES = [
  "Customize Environment",
  "Connect Assets",
  "Analyze Events & Logs",
  "Investigate Threats",
  "Respond & Contain",
  "View Security Operations Center",
];

const stageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.25, ease: "easeIn" as const } },
};

const qVariants = {
  enter:  (dir: number) => ({ x: dir > 0 ? 50 : -50, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.3, ease: "easeOut" as const } },
  exit:   (dir: number) => ({ x: dir < 0 ? 50 : -50, opacity: 0, transition: { duration: 0.2, ease: "easeIn" as const } }),
};

// ── Transition configs ────────────────────────────────────────────────────────

const TRANSITION_CONFIGS: Record<number, {
  agent: string; number: string; color: string; bg: string;
  tagline: string; capabilities: string[];
}> = {
  0: {
    agent: "Discover agent", number: "01",
    color: "#1D9E75", bg: "rgba(29,158,117,0.12)",
    tagline: "Proactive Defense and Visibility Towards Digital Assets",
    capabilities: [
      "Real-time visibility across all assets",
      "Automatically discovers unmanaged assets",
      "Unified view of assets, users, and vulnerabilities",
    ],
  },
  1: {
    agent: "Detect agent", number: "02",
    color: "#BA7517", bg: "rgba(186,117,23,0.12)",
    tagline: "Detect Within Seconds, Leaving No Place for Threats to Hide",
    capabilities: [
      "Detects real threats in real time",
      "Reduces false positives with AI validation",
      "Delivers high-confidence alerts",
    ],
  },
  2: {
    agent: "Investigate agent", number: "03",
    color: "#D85A30", bg: "rgba(216,90,48,0.12)",
    tagline: "Uncover Hidden Threats & Accelerate Response with Deep Forensic Insight",
    capabilities: [
      "AI-powered threat hunting and forensics",
      "Reconstructs attack timelines quickly",
      "Accelerates root cause analysis",
    ],
  },
  3: {
    agent: "Respond agent", number: "04",
    color: "#A32D2D", bg: "rgba(163,45,45,0.12)",
    tagline: "Orchestrate Swift Containment & Streamline Incident Management",
    capabilities: [
      "Orchestrates incident response workflows",
      "Accelerates containment and remediation",
      "Provides AI-driven response recommendations",
    ],
  },
  4: {
    agent: "Report agent", number: "05",
    color: "#534AB7", bg: "rgba(83,74,183,0.12)",
    tagline: "Translate Security Data into Business Insight & Actionable Risk Intelligence",
    capabilities: [
      "Transforms security data into insights",
      "Measures cyber risk and resilience",
      "Simplifies NCA and SAMA reporting",
    ],
  },
};

// ── CountUp hook ─────────────────────────────────────────────────────────────

function useCountUp(target: number, duration: number, start: boolean): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!start) return;
    const steps = 60;
    const inc = target / steps;
    let current = 0;
    const id = setInterval(() => {
      current = Math.min(current + inc, target);
      setVal(Math.round(current));
      if (current >= target) clearInterval(id);
    }, duration / steps);
    return () => clearInterval(id);
  }, [start, target, duration]);
  return val;
}

// ── Shadow SOC data ──────────────────────────────────────────────────────────

const SHADOW_SOC: Record<string, { threats: string[]; focus: string }> = {
  "Banking / Financial Services": {
    threats: ["23 credential stuffing attempts", "4 privileged account anomalies", "2 PCI-DSS compliance gaps"],
    focus: "PCI-DSS & SAMA compliance",
  },
  "Healthcare": {
    threats: ["18 unauthorized access attempts on patient records", "3 ransomware indicators", "5 HIPAA gaps"],
    focus: "HIPAA & data privacy",
  },
  "Government": {
    threats: ["31 phishing attempts blocked", "7 policy violations", "4 insider threat indicators"],
    focus: "NCA compliance",
  },
  "Retail": {
    threats: ["19 card-skimming probes", "6 POS anomalies", "3 supply-chain risks"],
    focus: "PCI-DSS & supply chain",
  },
  "Technology": {
    threats: ["14 API abuse attempts", "8 secret leakage signals", "5 SaaS misconfigurations"],
    focus: "DevSecOps & cloud posture",
  },
  "Manufacturing": {
    threats: ["12 OT/ICS anomalies", "6 firmware integrity alerts", "3 remote-access abuses"],
    focus: "OT security & compliance",
  },
};

// ── Lifecycle phases for Welcome Screen ──────────────────────────────────────

const LIFECYCLE_PHASES = [
  {
    badge: "MONITORING",
    badgeCls: "bg-blue-500/15 border-blue-500/30 text-blue-400",
    dot: "bg-blue-400",
    label: "Monitoring 328 assets across your environment…",
  },
  {
    badge: "THREAT DETECTED",
    badgeCls: "bg-red-500/15 border-red-500/30 text-red-400",
    dot: "bg-red-400",
    label: "Anomaly flagged on DESKTOP-SRV03",
  },
  {
    badge: "RESOLVED",
    badgeCls: "bg-green-500/15 border-green-500/30 text-green-400",
    dot: "bg-green-400",
    label: "Threat resolved in 4 min 12 s",
  },
];

// ── Event timeline for Stage 3 ────────────────────────────────────────────────

const EVENT_TIMELINE = [
  { ago: "1 min ago",  text: "DNS anomaly detected on DESKTOP-SRV03",               vector: "Network"  },
  { ago: "3 min ago",  text: "Auth spike — 47 failed logins from 10.0.0.88",         vector: "Identity" },
  { ago: "5 min ago",  text: "Firewall blocked outbound to 185.x.x.x (C2 beacon)",   vector: "Network"  },
  { ago: "7 min ago",  text: "AWS S3 exfil attempt — 2.3 GB unusual egress",         vector: "Cloud"    },
  { ago: "9 min ago",  text: "Phishing email bypassed filter — malicious link opened",vector: "Email"    },
  { ago: "12 min ago", text: "Lateral movement detected — 3 hops across subnet",     vector: "Endpoint" },
];

const MITRE_TAGS = [
  { id: "T1078", name: "Valid Accounts",        tactic: "Initial Access",    count: 3 },
  { id: "T1021", name: "Remote Services",       tactic: "Lateral Movement",  count: 2 },
  { id: "T1071", name: "App Layer Protocol",    tactic: "C2",                count: 2 },
  { id: "T1566", name: "Phishing",              tactic: "Initial Access",    count: 1 },
  { id: "T1537", name: "Cloud Data Transfer",   tactic: "Exfiltration",      count: 1 },
];

const THREAT_INTEL_ORIGINS = [
  { country: "Russia",        iocs: 4, type: "C2 Infrastructure" },
  { country: "North Korea",   iocs: 2, type: "APT Group (Lazarus)" },
  { country: "China",         iocs: 1, type: "Spear Phishing Campaign" },
  { country: "Iran",          iocs: 1, type: "Ransomware Infrastructure" },
];

// ── Stage 1 callout labels ────────────────────────────────────────────────────

const CALLOUT_LABELS = [
  "Industry profile applied",
  "Org scale mapped",
  "Role-based view configured",
  "Goals locked in — generating…",
];

// ── Sidebar ──────────────────────────────────────────────────────────────────

function SidebarItem({ index, stageIndex, label }: { index: number; stageIndex: number; label: string }) {
  const done = index < stageIndex;
  const active = index === stageIndex;
  return (
    <div className="relative">
      {index < STAGES.length - 1 && (
        <div className="absolute left-[9px] top-6 w-px bg-white/8" style={{ bottom: "-8px" }} />
      )}
      <div className="flex items-start gap-3 mb-4">
        <div
          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 z-10 transition-all ${
            done
              ? "border-blue-500 bg-blue-500"
              : active
              ? "border-blue-400 bg-[#080c14]"
              : "border-white/15 bg-[#080c14]"
          }`}
        >
          {done && <Check className="w-3 h-3 text-white" />}
          {active && <div className="w-2 h-2 rounded-full bg-blue-400" />}
        </div>
        <span className={`text-sm leading-tight pt-0.5 transition-colors ${active ? "font-semibold text-white" : "text-slate-500"}`}>
          {label}
        </span>
      </div>
    </div>
  );
}

// ── Splash screen ────────────────────────────────────────────────────────────

const AGENT_SEQUENCE = [
  { label: "Discover agent",    color: "#1D9E75", delay: 0    },
  { label: "Detect agent",      color: "#BA7517", delay: 650  },
  { label: "Investigate agent", color: "#D85A30", delay: 1300 },
  { label: "Respond agent",     color: "#A32D2D", delay: 1950 },
  { label: "Report agent",      color: "#534AB7", delay: 2600 },
];

function SplashScreen({ onDone }: { onDone: () => void }) {
  const [activeCount, setActiveCount] = useState(0);

  useEffect(() => {
    const timers = AGENT_SEQUENCE.map((a, i) =>
      setTimeout(() => setActiveCount(i + 1), a.delay)
    );
    const done = setTimeout(onDone, 3500);
    return () => { timers.forEach(clearTimeout); clearTimeout(done); };
  }, [onDone]);

  return (
    <motion.div
      key="splash"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      style={{
        position: "absolute", inset: 0,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        background: "#080c14",
      }}
    >
      <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.2em",
        color: "#374151", textTransform: "uppercase", marginBottom: 48 }}>
        COGNNA NEXUS
      </p>

      <h1 style={{ fontSize: 26, fontWeight: 700, color: "#fff",
        textAlign: "center", marginBottom: 8 }}>
        Activating AI-Powered Security Operations
      </h1>
      <p style={{ fontSize: 13, color: "#4b5563", marginBottom: 48 }}>
        Initializing platform agents…
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 48, minWidth: 260 }}>
        {AGENT_SEQUENCE.map((agent, i) => {
          const active = i < activeCount;
          return (
            <motion.div
              key={agent.label}
              initial={{ opacity: 0, x: -12 }}
              animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
              transition={{ duration: 0.35 }}
              style={{ display: "flex", alignItems: "center", gap: 10 }}
            >
              <span style={{
                width: 8, height: 8, borderRadius: "50%",
                background: active ? agent.color : "#1f2937",
                animation: active ? "agentPulse 1.4s ease-in-out infinite" : "none",
                flexShrink: 0,
              }} />
              <span style={{ fontSize: 13, color: active ? "#e5e7eb" : "#374151",
                fontWeight: active ? 500 : 400, transition: "color 0.3s" }}>
                {agent.label}
              </span>
              {active && (
                <motion.span
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  style={{ fontSize: 10, color: agent.color, marginLeft: "auto" }}>
                  active
                </motion.span>
              )}
            </motion.div>
          );
        })}
      </div>

      <div style={{ width: 260, height: 2, background: "#1f2937", borderRadius: 1, overflow: "hidden" }}>
        <motion.div
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{ duration: 3.3, ease: "linear" }}
          style={{ height: "100%", background: "#1D9E75", borderRadius: 1 }}
        />
      </div>
    </motion.div>
  );
}

// ── Stage 0: Welcome ─────────────────────────────────────────────────────────

function Stage0({ onStart }: { onStart: () => void }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setPhase((p) => (p + 1) % 3), 3500);
    return () => clearInterval(id);
  }, []);

  const currentPhase = LIFECYCLE_PHASES[phase];

  return (
    <motion.div key="s0" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="flex h-full">

      {/* Left: welcome content */}
      <div className="flex-1 flex flex-col justify-center px-16 py-12 border-r border-white/5">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold tracking-wide mb-8 w-fit">
          <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
          AI-Powered Security Operations
        </div>

        <h1 className="text-4xl font-bold text-white leading-tight mb-4">Welcome to COGNNA</h1>
        <p className="text-slate-400 text-base leading-relaxed mb-10 max-w-lg">
          COGNNA activates AI-powered security operations to help your organization monitor assets, detect threats, and improve compliance readiness in real time.
        </p>

        <div className="space-y-5 mb-12">
          {[
            { icon: Shield,   label: "Continuous Threat Detection",      desc: "Detect and validate suspicious activity across endpoints, servers, identities, and cloud infrastructure." },
            { icon: Layers,   label: "Compliance Readiness Visibility",  desc: "Measure operational resilience and readiness across frameworks like NCA and SAMA." },
            { icon: Activity, label: "AI-Powered Incident Response",     desc: "Reduce false positives and accelerate investigations with AI-correlated incident workflows." },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <Icon className="w-4 h-4 text-blue-400" />
              </div>
              <div className="pt-0.5">
                <p className="text-sm font-semibold text-white mb-0.5">{label}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={onStart}
          className="flex items-center gap-2 px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-all w-fit shadow-lg shadow-blue-500/20"
        >
          Activate My SOC
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Right: InfraViz with lifecycle animation overlay */}
      <div className="w-2/5 shrink-0 bg-[#060a12] relative overflow-hidden">
        <div className="absolute top-4 right-4 text-xs text-slate-700 font-mono uppercase tracking-wider z-10">
          Infrastructure Preview
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#060a12] to-transparent z-10" />

        {/* Lifecycle phase badge */}
        <div className="absolute bottom-10 left-0 right-0 flex justify-center z-20 px-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={phase}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
              className="flex items-start gap-3 px-4 py-3 rounded-xl bg-[#0a0f1a]/90 border border-white/10 backdrop-blur-sm w-full max-w-xs"
            >
              <div className={`w-2 h-2 rounded-full shrink-0 mt-1 animate-pulse ${currentPhase.dot}`} />
              <div className="flex-1 min-w-0">
                <span className={`inline-block text-[9px] font-bold tracking-widest px-1.5 py-0.5 rounded border mb-1 ${currentPhase.badgeCls}`}>
                  {currentPhase.badge}
                </span>
                <p className="text-xs text-slate-400 leading-snug">{currentPhase.label}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="w-full min-h-[460px] h-full">
          <InfraViz stepIndex={5} />
        </div>
      </div>
    </motion.div>
  );
}

interface Stage1Props {
  answers: { industry: string; orgSize: string; title: string; mainGoal: string[] };
  setAnswers: React.Dispatch<React.SetStateAction<{ industry: string; orgSize: string; title: string; mainGoal: string[] }>>;
  onNext: () => void;
  onBack: () => void;
  saving: boolean;
  caseId: string | null;
  setCaseId: (id: string | null) => void;
  isDelegated: boolean;
  setIsDelegated: (v: boolean) => void;
  teammateEmail: string | null;
  setTeammateEmail: (v: string | null) => void;
  isPreview?: boolean;
  assignmentId: string;
}

function Stage1({
  answers,
  setAnswers,
  onNext,
  onBack,
  saving,
  caseId,
  setCaseId,
  isDelegated,
  setIsDelegated,
  teammateEmail,
  setTeammateEmail,
  isPreview = false,
  assignmentId,
}: Stage1Props) {
  const [qIdx, setQIdx]           = useState(0);
  const [direction, setDirection] = useState(1);
  const [ctaClicked, setCtaClicked] = useState(false);

  // Delegation state
  const [showDelegation, setShowDelegation] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(false);
  const [teammateName, setTeammateName] = useState("");
  const [localTeammateEmail, setLocalTeammateEmail] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [generatingInvite, setGeneratingInvite] = useState(false);
  const [inviteError, setInviteError] = useState("");

  const EXECUTIVE_TITLES = [
    "CEO", "CISO", "Founder", "Co-Founder", 
    "Information Security Manager", "IT Security Manager", "Cybersecurity Manager"
  ];

  const isExecutiveTitleSelected = EXECUTIVE_TITLES.includes(answers.title);

  const answeredCount = [
    !!answers.industry,
    !!answers.orgSize,
    !!answers.title,
    answers.mainGoal.length > 0,
  ].filter(Boolean).length;

  const INFRA_STEPS = [0, 2, 4, 5, 5] as const;
  const infraStep = INFRA_STEPS[answeredCount] ?? 5;

  function advance() {
    setDirection(1);
    setQIdx((i) => i + 1);
  }

  function goBack() {
    if (qIdx === 0) { onBack(); return; }
    setDirection(-1);
    setQIdx((i) => i - 1);
  }

  function selectAndAdvance(field: "industry" | "orgSize", value: string) {
    setAnswers((a) => ({ ...a, [field]: value }));
    setTimeout(() => { setDirection(1); setQIdx((i) => i + 1); }, 320);
  }

  const handleTitleNext = () => {
    if (isExecutiveTitleSelected) {
      setShowDelegation(true);
    } else {
      advance();
    }
  };

  const handleGenerateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localTeammateEmail || !localTeammateEmail.includes("@")) {
      setInviteError("Please enter a valid email address.");
      return;
    }
    setInviteError("");
    setGeneratingInvite(true);

    if (isPreview) {
      setInviteLink(`${window.location.origin}/onboarding/invite?token=preview-token`);
      setTeammateEmail(localTeammateEmail);
      setInviteSuccess(true);
      setGeneratingInvite(false);
      return;
    }

    try {
      // 1. Create or get case
      const caseRes = await fetch("/api/onboarding/case", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const caseData = await caseRes.json();
      if (!caseRes.ok) throw new Error(caseData.error || "Failed to create/fetch onboarding case");
      
      const newCaseId = caseData.case.id;
      setCaseId(newCaseId);

      // 2. Generate invite
      const inviteRes = await fetch("/api/onboarding/case/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: localTeammateEmail, name: teammateName, assignmentId }),
      });
      const inviteData = await inviteRes.json();
      if (!inviteRes.ok) throw new Error(inviteData.error || "Failed to generate invite token");

      setInviteLink(inviteData.inviteLink);
      setTeammateEmail(localTeammateEmail);
      setIsDelegated(true);
      setInviteSuccess(true);
    } catch (err: any) {
      setInviteError(err.message || "Something went wrong generating the invite.");
    } finally {
      setGeneratingInvite(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cardCls = (sel: boolean) =>
    `px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer text-left ${
      sel ? "bg-blue-500/15 border-blue-500/40 text-blue-300" : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
    }`;

  const pillCls = (sel: boolean) =>
    `px-4 py-2 rounded-full border text-sm font-medium transition-all cursor-pointer ${
      sel ? "bg-blue-500/15 border-blue-500/40 text-blue-300" : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
    }`;

  const BackBtn = () => (
    <button onClick={goBack} className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-sm font-medium transition-all">
      Back
    </button>
  );

  const QUESTIONS = [
    {
      label: "What is your industry?",
      node: (
        <div>
          <div className="grid grid-cols-2 gap-2">
            {["Banking / Financial Services", "Healthcare", "Government", "Retail", "Technology", "Manufacturing"].map((opt) => (
              <button key={opt} onClick={() => selectAndAdvance("industry", opt)} className={cardCls(answers.industry === opt)}>
                {opt}
              </button>
            ))}
          </div>
          <div className="mt-5"><BackBtn /></div>
        </div>
      ),
    },
    {
      label: "What is your organization size?",
      node: (
        <div>
          <div className="grid grid-cols-2 gap-2">
            {["1–50", "50–100", "100–500", "500–3000+"].map((opt) => (
              <button key={opt} onClick={() => selectAndAdvance("orgSize", opt)} className={cardCls(answers.orgSize === opt)}>
                {opt}
              </button>
            ))}
          </div>
          <div className="mt-5"><BackBtn /></div>
        </div>
      ),
    },
    {
      label: "What is your title?",
      node: (
        <div className="space-y-4">
          <select
            value={answers.title}
            onChange={(e) => setAnswers((a) => ({ ...a, title: e.target.value }))}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-blue-500/50 text-sm cursor-pointer"
          >
            <option value="" disabled className="bg-[#0a0f1a]">Select your title</option>
            {["CEO", "CTO", "Founder", "Co-Founder", "Information Security Manager", "IT Security Manager", "Cybersecurity Manager", "CISO"].map((opt) => (
              <option key={opt} value={opt} className="bg-[#0a0f1a]">{opt}</option>
            ))}
          </select>
          <div className="flex items-center gap-3 mt-5">
            <BackBtn />
            <AnimatePresence>
              {answers.title && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <button onClick={handleTitleNext} className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all">
                    Next <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ),
    },
    {
      label: "What is your main goal?",
      node: (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {["NCA / SAMA Readiness", "Threat Detection", "Reduce False Positives", "SOC Visibility", "Vulnerability Management"].map((opt) => {
              const sel = answers.mainGoal.includes(opt);
              return (
                <button
                  key={opt}
                  onClick={() => setAnswers((a) => ({
                    ...a,
                    mainGoal: sel ? a.mainGoal.filter((g) => g !== opt) : [...a.mainGoal, opt],
                  }))}
                  className={pillCls(sel)}
                >
                  {sel && <Check className="w-3 h-3 inline mr-1.5" />}
                  {opt}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 mt-5">
            <button onClick={() => {
              if (isExecutiveTitleSelected) {
                setShowDelegation(true);
              } else {
                goBack();
              }
            }} className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-sm font-medium transition-all">
              Back
            </button>
            <AnimatePresence>
              {answers.mainGoal.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <button onClick={() => { setCtaClicked(true); onNext(); }} disabled={saving} className="flex items-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all disabled:opacity-50">
                    {saving ? "Building..." : "Build My SOC"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ),
    },
  ];

  const currentQ = QUESTIONS[qIdx];

  return (
    <motion.div key="s1" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="flex h-full">

      {/* Left: questions */}
      <div className="flex-1 flex flex-col px-10 py-10 border-r border-white/5 overflow-y-auto">
        <div className="shrink-0">
          <p className="text-xs font-semibold text-blue-400 tracking-widest uppercase mb-2">WELCOME TO COGNNA</p>
          <h1 className="text-2xl font-bold text-white mb-1">Let's personalize your Security Operations Center</h1>
          <p className="text-slate-400 text-sm">We'll generate a realistic security environment tailored to your organization.</p>
          {!showDelegation && (
            <div className="flex items-center gap-1.5 mt-5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`rounded-full transition-all duration-300 ${
                  i === qIdx ? "w-6 h-1.5 bg-blue-500" : i < qIdx ? "w-1.5 h-1.5 bg-blue-500/50" : "w-1.5 h-1.5 bg-white/10"
                }`} />
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 w-full max-w-lg">
          <AnimatePresence mode="wait">
            {showDelegation ? (
              <motion.div
                key="delegation-root"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="space-y-5"
              >
                {!showInviteForm ? (
                  <div className="space-y-4">
                    <h3 className="text-base font-semibold text-white">Delegation Option</h3>
                    <p className="text-sm text-slate-400 leading-relaxed font-normal">
                      Some technical questions (such as connecting AWS/Azure clouds, linking local directory servers, or configuring endpoint logs) might be better answered by your technical lead, CTO, or security architect.
                    </p>
                    <div className="flex flex-col gap-3 pt-2">
                      <button
                        onClick={() => {
                          setShowInviteForm(true);
                          setInviteSuccess(false);
                        }}
                        className="w-full text-left p-4 rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/15 transition-all flex items-start gap-3.5 group cursor-pointer"
                      >
                        <Users className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors">Invite a Technical Teammate</p>
                          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                            Generate a secure invite link to send to your CTO or developer. They will configure the technical infrastructure while you continue.
                          </p>
                        </div>
                      </button>
                      <button
                        onClick={() => {
                          setShowDelegation(false);
                          advance();
                        }}
                        className="w-full text-left p-4 rounded-xl border border-white/8 bg-white/3 hover:bg-white/5 transition-all flex items-start gap-3.5 group cursor-pointer"
                      >
                        <Shield className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-white group-hover:text-slate-200 transition-colors">I will configure everything myself</p>
                          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                            You will answer all business, operational, and technical infrastructure questions yourself.
                          </p>
                        </div>
                      </button>
                    </div>
                    <button
                      onClick={() => setShowDelegation(false)}
                      className="text-xs text-slate-500 hover:text-slate-300 transition-colors pt-2 block cursor-pointer"
                    >
                      ← Back to Title
                    </button>
                  </div>
                ) : !inviteSuccess ? (
                  <form onSubmit={handleGenerateInvite} className="space-y-4">
                    <h3 className="text-base font-semibold text-white">Invite Technical Teammate</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Enter your teammate's email and name to generate a secure authentication link.
                    </p>

                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-400 block mb-1">Teammate Email <span className="text-red-400">*</span></label>
                        <input
                          type="email"
                          required
                          value={localTeammateEmail}
                          onChange={(e) => setLocalTeammateEmail(e.target.value)}
                          placeholder="cto@yourcompany.com"
                          className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/40 text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-400 block mb-1">Teammate Name (Optional)</label>
                        <input
                          type="text"
                          value={teammateName}
                          onChange={(e) => setTeammateName(e.target.value)}
                          placeholder="Ahmed"
                          className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/40 text-sm"
                        />
                      </div>
                    </div>

                    {inviteError && <p className="text-xs text-red-400">{inviteError}</p>}

                    <div className="flex items-center gap-3 pt-3">
                      <button
                        type="button"
                        onClick={() => setShowInviteForm(false)}
                        className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white text-sm font-medium transition-all"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={generatingInvite}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {generatingInvite ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Generating link...
                          </>
                        ) : (
                          "Generate Link"
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center mb-1">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    </div>
                    <h3 className="text-base font-semibold text-white">Invite Link Generated!</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Copy the unique, secure link below and share it with your teammate. They will configure the technical infrastructure.
                    </p>

                    <div className="flex gap-2 bg-white/5 border border-white/10 rounded-xl p-3 items-center">
                      <span className="text-xs font-mono text-slate-400 select-all truncate flex-1">{inviteLink}</span>
                      <button
                        type="button"
                        onClick={copyToClipboard}
                        className="flex items-center gap-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/20 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copied ? "Copied!" : "Copy"}
                      </button>
                    </div>

                    <div className="flex flex-col gap-2 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setShowDelegation(false);
                          setShowInviteForm(false);
                          setInviteSuccess(false);
                          advance();
                        }}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-all shadow-md text-center cursor-pointer"
                      >
                        Continue Experience Now
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowInviteForm(false);
                          setInviteSuccess(false);
                        }}
                        className="text-xs text-slate-600 hover:text-slate-400 transition-colors text-center py-1.5 cursor-pointer"
                      >
                        Replace teammate / Invite again
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div key={qIdx} custom={direction} variants={qVariants} initial="enter" animate="center" exit="exit">
                <p className="text-base font-semibold text-slate-200 mb-5">{currentQ.label}</p>
                {currentQ.node}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right: InfraViz with real-time callout */}
      <div className="w-2/5 shrink-0 bg-[#060a12] relative overflow-y-auto">
        <div className="absolute top-4 right-4 text-xs text-slate-700 font-mono uppercase tracking-wider z-10">
          Infrastructure Preview
        </div>

        <AnimatePresence>
          {answeredCount >= 1 && (
            <motion.div
              key="callout"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute bottom-6 left-4 right-4 z-20"
            >
              <div className="px-3 py-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 backdrop-blur-sm">
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="w-3 h-3 text-blue-400 shrink-0" />
                  <span className="text-[10px] font-bold text-blue-400 tracking-wide uppercase">Your environment is taking shape in real time</span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={answeredCount}
                    initial={{ opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-xs text-slate-400"
                  >
                    {CALLOUT_LABELS[answeredCount - 1]}
                  </motion.p>
                </AnimatePresence>
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 5,
                  fontSize: 11, marginTop: 6,
                  color:      ctaClicked ? "#1D9E75" : "#185FA5",
                  background: ctaClicked ? "#E1F5EE" : "#E6F1FB",
                  border:     `0.5px solid ${ctaClicked ? "#0F6E56" : "#185FA5"}`,
                  borderRadius: 20, padding: "2px 8px",
                  transition: "all 0.3s",
                }}>
                  <span style={{
                    width: 6, height: 6, borderRadius: "50%",
                    background: ctaClicked ? "#1D9E75" : "#185FA5",
                    display: "inline-block",
                  }} />
                  {ctaClicked ? "Discover agent initializing…" : "Profiling your environment…"}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="w-full min-h-[460px] h-full">
          <InfraViz stepIndex={infraStep} />
        </div>
      </div>
    </motion.div>
  );
}

// ── Stage 2: Connect Assets ──────────────────────────────────────────────────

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
      { id: "dns",      label: "DNS",              detail: "DNS traffic captured" },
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

const SCAN_SOURCES = [
  { key: "endpoint",   label: "Endpoint logs",    assetIds: ["windows", "mac"] },
  { key: "iam",        label: "IAM / Identity",   assetIds: ["dc"] },
  { key: "network",    label: "Network traffic",  assetIds: ["dns", "firewall"] },
  { key: "intrusion",  label: "Intrusion data",   assetIds: ["ids"] },
  { key: "server",     label: "Server telemetry", assetIds: ["linux"] },
  { key: "directory",  label: "Directory objects",assetIds: ["ad"] },
  { key: "cloud",      label: "Cloud APIs",       assetIds: ["aws", "azure"] },
  { key: "shadowit",   label: "Shadow IT scan",   assetIds: ["saas"] },
];

const ASSET_ROWS: { ids: string[]; label: string; totals: Record<string, number> }[] = [
  { ids: ["windows", "mac"], label: "endpoints",          totals: { windows: 328, mac: 47 } },
  { ids: ["linux"],          label: "servers",            totals: { linux: 14 } },
  { ids: ["ad"],             label: "directory objects",  totals: { ad: 7241 } },
  { ids: ["dc"],             label: "domain controllers", totals: { dc: 3 } },
  { ids: ["aws"],            label: "cloud instances",     totals: { aws: 20 } as Record<string, number> },
  { ids: ["azure"],          label: "virtual machines",    totals: { azure: 6 } as Record<string, number> },
  { ids: ["saas"],           label: "unmanaged SaaS apps", totals: { saas: 7 } as Record<string, number> },
];

const TOPO_NODES = [
  { id: "cloud", cx: 140, cy: 18,  color: "#38bdf8", label: "CL", assetTrigger: null as string | null       },
  { id: "fw",    cx: 140, cy: 58,  color: "#fbbf24", label: "FW", assetTrigger: "firewall" as string | null },
  { id: "srv1",  cx:  60, cy: 100, color: "#2dd4bf", label: "SV", assetTrigger: "linux"   as string | null },
  { id: "srv2",  cx: 220, cy: 100, color: "#2dd4bf", label: "SV", assetTrigger: "linux"   as string | null },
  { id: "db",    cx: 140, cy: 100, color: "#a78bfa", label: "DB", assetTrigger: "ad"      as string | null },
  { id: "net",   cx:  60, cy: 145, color: "#4ade80", label: "NT", assetTrigger: "dns"     as string | null },
  { id: "auth",  cx: 140, cy: 145, color: "#f87171", label: "AU", assetTrigger: "dc"      as string | null },
  { id: "ep",    cx: 220, cy: 145, color: "#60a5fa", label: "EP", assetTrigger: "windows" as string | null },
  { id: "awsnode", cx: 260, cy: 58, color: "#f97316", label: "AW", assetTrigger: "aws" as string | null },
];

const TOPO_EDGES = [
  { from: "cloud", to: "fw"   },
  { from: "fw",    to: "srv1" },
  { from: "fw",    to: "db"   },
  { from: "fw",    to: "srv2" },
  { from: "srv1",  to: "net"  },
  { from: "db",    to: "auth" },
  { from: "srv2",  to: "ep"   },
  { from: "cloud", to: "awsnode" },
];

const ASSET_CRITICALITY: Record<string, { level: "CRITICAL" | "HIGH" | "MEDIUM"; color: string; bg: string }> = {
  windows:  { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
  linux:    { level: "CRITICAL", color: "#E24B4A", bg: "#2d1212" },
  mac:      { level: "MEDIUM",   color: "#378ADD", bg: "#0e1e30" },
  dc:       { level: "CRITICAL", color: "#E24B4A", bg: "#2d1212" },
  firewall: { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
  ids:      { level: "MEDIUM",   color: "#378ADD", bg: "#0e1e30" },
  dns:      { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
  ad:       { level: "CRITICAL", color: "#E24B4A", bg: "#2d1212" },
  aws:      { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
  azure:    { level: "MEDIUM",   color: "#378ADD", bg: "#0e1e30" },
  saas:     { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
};

const TOP_VULNERABILITIES = [
  { cve: "CVE-2024-1234", asset: "DESKTOP-SRV03", severity: "CRITICAL", score: "9.8" },
  { cve: "CVE-2024-5678", asset: "linux-srv-02", severity: "HIGH", score: "7.5" },
  { cve: "CVE-2023-9101", asset: "AWS EC2 i-04f", severity: "HIGH", score: "7.2" },
];

function AssetCountRow({
  ids, label, totals, selected,
}: { ids: string[]; label: string; totals: Record<string, number>; selected: string[] }) {
  const active = ids.filter((id) => selected.includes(id));
  const total  = active.reduce((sum, id) => sum + (totals[id] ?? 0), 0);
  const count  = useCountUp(total, 800, active.length > 0);
  if (active.length === 0) return null;
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
      <span style={{ fontFamily: "monospace", fontSize: 18, fontWeight: 500, color: "#fff", minWidth: 52 }}>
        {count.toLocaleString()}
      </span>
      <span style={{ fontSize: 11, color: "#6b7280" }}>{label}</span>
    </div>
  );
}

function TopoGraph({ selected }: { selected: string[] }) {
  const visibleIds = new Set<string>(["cloud"]);
  TOPO_NODES.forEach((n) => {
    if (n.assetTrigger === null || selected.includes(n.assetTrigger)) visibleIds.add(n.id);
  });
  const visibleEdges = TOPO_EDGES.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to));
  const nodeMap = Object.fromEntries(TOPO_NODES.map((n) => [n.id, n]));

  return (
    <svg viewBox="0 0 280 165" width="100%" height="165">
      {visibleEdges.map((e) => {
        const f = nodeMap[e.from], t = nodeMap[e.to];
        return (
          <motion.line key={`${e.from}-${e.to}`}
            x1={f.cx} y1={f.cy} x2={t.cx} y2={t.cy}
            stroke="rgba(99,179,237,0.2)" strokeWidth="1" strokeDasharray="3 3"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
          />
        );
      })}
      {TOPO_NODES.map((n) => (
        <motion.g key={n.id}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={visibleIds.has(n.id) ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
          style={{ transformOrigin: `${n.cx}px ${n.cy}px` }}
          transition={{ duration: 0.3, ease: "backOut" }}
        >
          <circle cx={n.cx} cy={n.cy} r={12} fill={`${n.color}22`} stroke={n.color} strokeWidth="1" />
          <text x={n.cx} y={n.cy} textAnchor="middle" dominantBaseline="middle"
            fill={n.color} fontSize="7" fontWeight="600" fontFamily="monospace">
            {n.label}
          </text>
        </motion.g>
      ))}
    </svg>
  );
}

function CoverageCircle({ pct }: { pct: number }) {
  const r = 28, sw = 5;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{ textAlign: "center" }}>
      <p style={{ fontSize: 11, color: "#6b7280", marginBottom: 4 }}>Asset coverage</p>
      <svg width="72" height="72" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#1f2937" strokeWidth={sw} />
        <motion.circle cx="36" cy="36" r={r} fill="none"
          stroke="#1D9E75" strokeWidth={sw} strokeDasharray={circ} strokeLinecap="round"
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - pct / 100) }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{ transform: "rotate(-90deg)", transformOrigin: "36px 36px" }}
        />
        <text x="36" y="34" textAnchor="middle" fill="white" fontSize="13" fontWeight="500">{pct}%</text>
        <text x="36" y="47" textAnchor="middle" fill="#6b7280" fontSize="9">coverage</text>
      </svg>
    </div>
  );
}

function DiscoverPanel({
  selected, deploying, coverage,
}: { selected: string[]; deploying: string | null; coverage: number }) {
  const [sourceStatus, setSourceStatus] = useState<Record<string, "waiting" | "scanning" | "done">>({});

  useEffect(() => {
    const schedule = [
      { key: "endpoint", scanAt: 0,    doneAt: 2000 },
      { key: "server",   scanAt: 1200, doneAt: 3200 },
      { key: "network",  scanAt: 2400, doneAt: 4400 },
    ];
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const { key, scanAt, doneAt } of schedule) {
      timers.push(setTimeout(() => setSourceStatus((s) => ({ ...s, [key]: "scanning" })), scanAt));
      timers.push(setTimeout(() => setSourceStatus((s) => ({ ...s, [key]: "done"     })), doneAt));
    }
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (!deploying) return;
    const source = SCAN_SOURCES.find((s) => s.assetIds.includes(deploying));
    if (!source) return;
    setSourceStatus((s) => {
      if (s[source.key] === "done") return s;
      return { ...s, [source.key]: "scanning" };
    });
    const t = setTimeout(() => setSourceStatus((s) => ({ ...s, [source.key]: "done" })), 2000);
    return () => clearTimeout(t);
  }, [deploying]);

  return (
    <div style={{ background: "#0d1117", height: "100%", padding: 16, overflowY: "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: "#1D9E75" }}>Discover agent</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, color: "#1D9E75" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#1D9E75", animation: "agentPulse 1.4s ease-in-out infinite" }} />
          Live
        </span>
      </div>

      <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
        Scanning sources
      </p>
      {SCAN_SOURCES.map((src) => {
        const status = sourceStatus[src.key] ?? "waiting";
        return (
          <div key={src.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 5, paddingBottom: 5 }}>
            <span style={{ fontSize: 12, color: "#9ca3af" }}>{src.label}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }}>
              {status === "waiting"  && (<><span style={{ width: 5, height: 5, borderRadius: "50%", background: "#374151" }} /><span style={{ color: "#4b5563" }}>Waiting…</span></>)}
              {status === "scanning" && (<><span style={{ width: 5, height: 5, borderRadius: "50%", background: "#f59e0b", animation: "agentPulse 1.4s ease-in-out infinite" }} /><span style={{ color: "#f59e0b" }}>Scanning…</span></>)}
              {status === "done"     && (<><span style={{ width: 5, height: 5, borderRadius: "50%", background: "#1D9E75" }} /><span style={{ color: "#1D9E75" }}>✓ Done</span></>)}
            </span>
          </div>
        );
      })}

      <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "12px 0" }} />

      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div key="discovered" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div>
              <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
                Assets discovered
              </p>
              {ASSET_ROWS.map((row) => (
                <AssetCountRow key={row.label} ids={row.ids} label={row.label} totals={row.totals} selected={selected} />
              ))}
            </div>
            <CoverageCircle pct={selected.length >= 6 ? 61 : coverage} />
          </motion.div>
        )}
      </AnimatePresence>

      {selected.length > 0 && <div style={{ height: 1, background: "rgba(255,255,255,0.06)", marginBottom: 12 }} />}

      <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>
        Topology building
      </p>
      <TopoGraph selected={selected} />

      <AnimatePresence>
        {(selected.includes("ad") || selected.includes("dc")) && (
          <motion.div
            key="identity"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.4 }}
            style={{ marginTop: 12 }}
          >
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", marginBottom: 12 }} />
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
              User identity
            </p>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 11, color: "#9ca3af" }}>User accounts</span>
              <span style={{ fontSize: 11, fontWeight: 500, color: "#fff" }}>1,204</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 11, color: "#9ca3af" }}>Privileged accounts</span>
              <span style={{ fontSize: 11, fontWeight: 500, color: "#E24B4A" }}>43</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, color: "#9ca3af" }}>Stale accounts (&gt;90d)</span>
              <span style={{ fontSize: 11, fontWeight: 500, color: "#BA7517" }}>17</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected.includes("saas") && (
          <motion.div
            key="shadowit"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.4 }}
            style={{ marginTop: 12 }}
          >
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", marginBottom: 12 }} />
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
              Shadow IT detected
            </p>
            {[
              { name: "Dropbox (Personal)", risk: "Data Exfiltration" },
              { name: "Slack (Free Tier)", risk: "Data Retention Gap" },
              { name: "Notion (Unmanaged)", risk: "IP Exposure" },
            ].map((app) => (
              <div
                key={app.name}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "4px 0",
                  borderBottom: "0.5px solid rgba(255,255,255,0.04)",
                }}
              >
                <span style={{ fontSize: 11, color: "#9ca3af" }}>{app.name}</span>
                <span style={{ fontSize: 10, color: "#BA7517", fontFamily: "monospace" }}>{app.risk}</span>
              </div>
            ))}
            <p style={{ fontSize: 10, color: "#6b7280", marginTop: 6 }}>
              +4 more unmanaged apps identified
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected.length >= 3 && (
          <motion.div
            key="vulns"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.4 }}
            style={{ marginTop: 12 }}
          >
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", marginBottom: 12 }} />
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
              Top vulnerabilities found
            </p>
            {TOP_VULNERABILITIES.map((v) => (
              <div
                key={v.cve}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 0",
                  borderBottom: "0.5px solid rgba(255,255,255,0.04)",
                }}
              >
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: "1px 5px",
                    borderRadius: 4,
                    flexShrink: 0,
                    color: v.severity === "CRITICAL" ? "#E24B4A" : "#BA7517",
                    background: v.severity === "CRITICAL" ? "#2d1212" : "#2a1d0a",
                  }}
                >
                  {v.severity}
                </span>
                <span style={{ fontSize: 10, fontFamily: "monospace", color: "#6b7280", flexShrink: 0 }}>{v.cve}</span>
                <span
                  style={{
                    fontSize: 10,
                    color: "#9ca3af",
                    flex: 1,
                    textAlign: "right",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {v.asset}
                </span>
              </div>
            ))}
            <p style={{ fontSize: 10, color: "#6b7280", marginTop: 6 }}>
              CVSS scored · 2 critical require immediate attention
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stage2({
  selected,
  setSelected,
  deploying,
  setDeploying,
  onNext,
}: {
  selected: string[];
  setSelected: React.Dispatch<React.SetStateAction<string[]>>;
  deploying: string | null;
  setDeploying: React.Dispatch<React.SetStateAction<string | null>>;
  onNext: () => void;
}) {
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    const id = setTimeout(() => setScanning(false), 900);
    return () => clearTimeout(id);
  }, []);

  const coverage = Math.min(Math.round((selected.length / 8) * 100), 100);
  const allItems = ASSET_GROUPS.flatMap((g) => g.items);
  const deployingDetail = allItems.find((a) => a.id === deploying)?.detail ?? "";

  function toggle(id: string) {
    if (selected.includes(id)) { setSelected((p) => p.filter((x) => x !== id)); return; }
    setSelected((p) => [...p, id]);
    setDeploying(id);
    setTimeout(() => setDeploying(null), 1500);
  }

  return (
    <motion.div key="s2" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="flex h-full">
      <div className="flex-1 px-10 py-10 overflow-y-auto border-r border-white/5">
        <p className="text-xs font-semibold text-blue-400 tracking-widest uppercase mb-2">STEP 2 OF 7</p>
      <h1 className="text-2xl font-bold text-white mb-1">Connect Your Security Assets</h1>
      <p className="text-slate-400 text-sm mb-6">COGNNA maps and monitors your critical infrastructure to assess operational resilience and compliance readiness.</p>

      {/* Scanning init bar */}
      <AnimatePresence>
        {scanning && (
          <motion.div key="scanning" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="mb-4 px-4 py-2.5 rounded-xl bg-blue-500/8 border border-blue-500/15 text-xs font-mono text-blue-400 flex items-center gap-2">
            <Loader2 className="w-3 h-3 animate-spin" />
            Scanning internal network and external attack surface…
          </motion.div>
        )}
      </AnimatePresence>

      {/* Deploy toast */}
      <AnimatePresence>
        {deploying && (
          <motion.div key="toast" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="mb-4 px-4 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-xs font-mono text-green-400">
            <span className="animate-pulse">Deploying monitoring agent...</span>{" "}✓ {deployingDetail}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {ASSET_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">{group.label}</p>
            <div className="grid grid-cols-2 gap-2">
              {group.items.map((asset) => {
                const sel = selected.includes(asset.id);
                const connecting = deploying === asset.id;
                return (
                  <button
                    key={asset.id}
                    onClick={() => toggle(asset.id)}
                    className={`px-4 py-3 rounded-xl border text-left text-sm transition-all ${
                      sel ? "bg-blue-500/15 border-blue-500/30 text-blue-300" : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {connecting ? (
                        <Loader2 className="w-3.5 h-3.5 shrink-0 text-blue-400 animate-spin" />
                      ) : sel ? (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
                          <Check className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                        </motion.div>
                      ) : null}
                      <span className="font-medium">{asset.label}</span>
                    </div>
                    {sel && !connecting && (
                      <>
                        <p className="text-xs text-green-400 mt-1 font-mono">✓ {asset.detail}</p>
                        {ASSET_CRITICALITY[asset.id] && (
                          <span
                            style={{
                              display: "inline-block",
                              marginTop: 4,
                              fontSize: 10,
                              fontWeight: 600,
                              padding: "1px 6px",
                              borderRadius: 4,
                              color: ASSET_CRITICALITY[asset.id].color,
                              background: ASSET_CRITICALITY[asset.id].bg,
                            }}
                          >
                            {ASSET_CRITICALITY[asset.id].level}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Coverage bar */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div key="coverage" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 p-4 rounded-xl bg-white/3 border border-white/8">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-slate-400">Asset Coverage Score</p>
              <span className="text-sm font-bold text-blue-400">{selected.length >= 6 ? "61%" : `${coverage}%`}</span>
            </div>
            <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-blue-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: selected.length >= 6 ? "61%" : `${coverage}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
            <p style={{ fontSize: 12, color: "#666", marginTop: 8 }}>
              Discover agent mapped {selected.length} asset{selected.length !== 1 ? "s" : ""} across{" "}
              {ASSET_GROUPS.filter((g) => g.items.some((item) => selected.includes(item.id))).length} categories
            </p>
          </motion.div>
        )}
      </AnimatePresence>

        <div className="mt-8">
          <button
            onClick={onNext}
            disabled={selected.length === 0}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all disabled:opacity-40 flex items-center gap-2"
          >
            Continue to Event Collection
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="w-2/5 shrink-0 overflow-hidden">
        <DiscoverPanel selected={selected} deploying={deploying} coverage={coverage} />
      </div>
    </motion.div>
  );
}

// ── Stage 3: Analyze Events & Logs ──────────────────────────────────────────

function buildLogLines(selected: string[]): string[] {
  const endpointCount = (selected.includes("windows") ? 328 : 0) + (selected.includes("mac") ? 47 : 0);
  const hasLinux  = selected.includes("linux");
  const hasDNS    = selected.includes("dns");
  const hasCloud  = selected.some(id => ["aws", "azure"].includes(id));
  const hasAD     = selected.some(id => ["ad", "dc"].includes(id));
  const hasSaaS   = selected.includes("saas");

  const lines: string[] = [];

  if (endpointCount > 0)
    lines.push(`[DETECT] Windows authentication logs received — ${endpointCount} endpoints reporting`);
  else if (hasLinux)
    lines.push(`[DETECT] Linux server syslog ingested — 14 servers reporting`);
  else
    lines.push(`[DETECT] Network traffic baseline established — activity monitoring active`);

  if (selected.includes("windows"))
    lines.push(`[DETECT] Microsoft Defender for Endpoint telemetry ingested`);
  else if (hasLinux)
    lines.push(`[DETECT] Linux file integrity monitoring alerts ingested`);
  else
    lines.push(`[DETECT] Firewall event stream connected — 412 rules active`);

  if (hasDNS)
    lines.push(`[DETECT] DNS anomalies detected — 3 suspicious queries flagged`);
  else
    lines.push(`[DETECT] Network layer anomaly — lateral movement pattern detected`);

  if (hasCloud)
    lines.push(`[DETECT] Cloud API anomaly — unusual ${selected.includes("aws") ? "AWS S3" : "Azure VM"} access pattern`);
  else if (hasAD)
    lines.push(`[DETECT] Active Directory anomaly — privileged account access pattern flagged`);
  else if (hasSaaS)
    lines.push(`[DETECT] Shadow IT risk — unauthorized SaaS data transfer detected`);
  else
    lines.push(`[DETECT] Identity correlation — 47 failed authentication attempts`);

  lines.push(`[DETECT] Email threat detected — phishing payload in attachment (SHA-256 matched)`);
  lines.push(`[DETECT] Threat intelligence matched — 2 IOCs against global feeds`);
  lines.push(`[DETECT] Correlating suspicious behavior across ${Math.min(selected.length + 1, 4)} attack vectors…`);
  lines.push(`[DETECT] Behavioral baseline computed — 7 deviations scored CRITICAL`);

  return lines;
}

const DETECTION_LAYERS = [
  { label: "Behavioral analysis",   pct: 73, count: "2,847 events",       delay: 0    },
  { label: "Rule-based detection",  pct: 91, count: "8,124 rules matched", delay: 400  },
  { label: "ML anomaly scoring",    pct: 58, count: "1,203 scored",        delay: 800  },
  { label: "Threat intel matching", pct: 34, count: "2 IOC matches",       delay: 1200 },
];

const THREAT_SCORES = [
  { sev: "CRITICAL", color: "#E24B4A", bgColor: "#2d1212", pct: 70, count: 7  },
  { sev: "HIGH",     color: "#BA7517", bgColor: "#2a1d0a", pct: 40, count: 3  },
  { sev: "MEDIUM",   color: "#378ADD", bgColor: "#0e1e30", pct: 20, count: 12 },
];

const DETECT_FEED = [
  { sev: "CRIT", text: "Lateral movement — DESKTOP-SRV03",   ago: "just now", mitre: "T1021", vector: "Endpoint" },
  { sev: "HIGH", text: "Brute force attempt — 47 failures",  ago: "12s ago",  mitre: "T1078", vector: "Identity" },
  { sev: "CRIT", text: "IOC match — known C2 beacon",        ago: "28s ago",  mitre: "T1071", vector: "Network"  },
  { sev: "MED",  text: "Unusual S3 egress — 2.3 GB",         ago: "41s ago",  mitre: "T1537", vector: "Cloud"    },
  { sev: "HIGH", text: "Phishing link opened — user at risk", ago: "55s ago",  mitre: "T1566", vector: "Email"    },
  { sev: "MED",  text: "DNS tunneling pattern detected",      ago: "2m ago",   mitre: "T1071", vector: "Network"  },
];

const FUNNEL_ROWS = [
  { label: "Raw alerts ingested",      value: 12847, isLast: false },
  { label: "After rule filtering",     value: 3291,  isLast: false },
  { label: "After ML scoring",         value: 127,   isLast: false },
  { label: "After context enrichment", value: 22,    isLast: false },
  { label: "Confirmed real threats",   value: 7,     isLast: true  },
];

const SEV_STYLES: Record<string, { bg: string; color: string }> = {
  CRIT: { bg: "#FCEBEB", color: "#A32D2D" },
  HIGH: { bg: "#FAEEDA", color: "#854F0B" },
  MED:  { bg: "#E6F1FB", color: "#185FA5" },
};

function MetricCard({ label, target, start }: { label: string; target: number; start: boolean }) {
  const val = useCountUp(target, 1800, start);
  return (
    <div className="p-4 rounded-xl bg-white/3 border border-white/8">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className="text-xl font-bold text-white">{val.toLocaleString()}</p>
    </div>
  );
}

function DetectionLayerRow({
  label, pct, count, delay, show,
}: { label: string; pct: number; count: string; delay: number; show: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
      transition={{ duration: 0.35, delay: show ? delay / 1000 : 0 }}
      style={{ marginBottom: 10 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 11, color: "#9ca3af" }}>{label}</span>
        <span style={{ fontSize: 10, color: "#BA7517", fontFamily: "monospace" }}>{show ? count : ""}</span>
      </div>
      <div style={{ height: 4, background: "#1f2937", borderRadius: 2, overflow: "hidden" }}>
        <motion.div
          style={{ height: "100%", background: "#BA7517", borderRadius: 2 }}
          initial={{ width: "0%" }}
          animate={show ? { width: `${pct}%` } : { width: "0%" }}
          transition={{ duration: 1.5, delay: show ? delay / 1000 : 0, ease: "easeOut" }}
        />
      </div>
    </motion.div>
  );
}

function ThreatScoreRow({
  sev, color, bgColor, pct, count, show,
}: { sev: string; color: string; bgColor: string; pct: number; count: number; show: boolean }) {
  const val = useCountUp(count, 600, show);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
      <span style={{ fontSize: 10, fontWeight: 600, color, minWidth: 60,
        background: bgColor, padding: "2px 6px", borderRadius: 4 }}>{sev}</span>
      <div style={{ flex: 1, height: 6, background: "#1f2937", borderRadius: 3, overflow: "hidden" }}>
        <motion.div
          style={{ height: "100%", background: color, borderRadius: 3 }}
          initial={{ width: "0%" }}
          animate={show ? { width: `${pct}%` } : { width: "0%" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
      <span style={{ fontSize: 12, fontWeight: 500, color: "#fff", minWidth: 16, textAlign: "right" }}>{val}</span>
    </div>
  );
}

function FunnelRow({
  label, value, isLast, show, rowDelay,
}: { label: string; value: number; isLast: boolean; show: boolean; rowDelay: number }) {
  const val = useCountUp(value, 600, show);
  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={show ? { opacity: 1, x: 0 } : { opacity: 0, x: -6 }}
      transition={{ duration: 0.3, delay: show ? rowDelay : 0 }}
      style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "5px 0", borderBottom: isLast ? "none" : "0.5px solid rgba(255,255,255,0.06)" }}
    >
      <span style={{ fontSize: 11, color: isLast ? "#BA7517" : "#6b7280" }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 500, color: isLast ? "#BA7517" : "#fff",
        display: "flex", alignItems: "center", gap: 4 }}>
        {val.toLocaleString()}
        {isLast && <span style={{ color: "#BA7517" }}>&#x2190;</span>}
      </span>
    </motion.div>
  );
}

function DetectPanel({
  linesCount, showPassingLine, showMetrics, showTimeline,
}: { linesCount: number; showPassingLine: boolean; showMetrics: boolean; showTimeline: boolean }) {
  const showSection1 = linesCount >= 1;
  const showSection2 = showPassingLine;
  const showSection3 = showMetrics && showPassingLine;
  const showSection4 = showTimeline;
  const isComplete   = showTimeline;

  const [showThreatCallout, setShowThreatCallout] = useState(false);
  useEffect(() => {
    if (!showSection2) return;
    const t = setTimeout(() => setShowThreatCallout(true), 800);
    return () => clearTimeout(t);
  }, [showSection2]);

  const [showNoiseStat, setShowNoiseStat] = useState(false);
  useEffect(() => {
    if (!showSection4) return;
    const t = setTimeout(() => setShowNoiseStat(true), 400 + FUNNEL_ROWS.length * 150);
    return () => clearTimeout(t);
  }, [showSection4]);

  return (
    <div style={{ background: "#0d1117", height: "100%", overflowY: "auto", padding: 16 }}>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: "#BA7517" }}>Detect agent</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11,
          color: isComplete ? "#1D9E75" : "#BA7517" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%",
            background: isComplete ? "#1D9E75" : "#BA7517",
            animation: isComplete ? "none" : "agentPulse 1.4s ease-in-out infinite" }} />
          {isComplete ? "Complete" : "Scanning"}
        </span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 10, color: "#4b5563" }}>412 rules active · 99.2% validated</span>
        <span style={{ fontSize: 10, color: "#1D9E75" }}>3 auto-tuned</span>
      </div>

      <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />

      <AnimatePresence>
        {showSection1 && (
          <motion.div key="layers"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }} style={{ marginBottom: 4 }}>
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
              letterSpacing: "0.06em", marginBottom: 10 }}>Detection layers active</p>
            {DETECTION_LAYERS.map((layer) => (
              <DetectionLayerRow key={layer.label} {...layer} show={showSection1} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSection1 && (
          <motion.div key="coverage-vectors"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            style={{ marginBottom: 10 }}>
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
              letterSpacing: "0.06em", marginBottom: 8 }}>Threat vectors covered</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {[
                { label: "Endpoint", color: "#60a5fa" },
                { label: "Cloud",    color: "#378ADD" },
                { label: "Identity", color: "#BA7517" },
                { label: "Network",  color: "#4ade80" },
                { label: "Email",    color: "#a78bfa" },
              ].map((v) => (
                <span key={v.label} style={{
                  fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20,
                  border: `1px solid ${v.color}40`, background: `${v.color}15`, color: v.color,
                }}>
                  {v.label}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {showSection2 && <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />}

      <AnimatePresence>
        {showSection2 && (
          <motion.div key="threats"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }} style={{ marginBottom: 4 }}>
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
              letterSpacing: "0.06em", marginBottom: 10 }}>Threat scoring</p>
            {THREAT_SCORES.map((row) => (
              <ThreatScoreRow key={row.sev} {...row} show={showSection2} />
            ))}
            <AnimatePresence>
              {showThreatCallout && (
                <motion.div key="callout"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
                  style={{ marginTop: 8, padding: "6px 10px", borderRadius: 8,
                    border: "1px solid rgba(186,117,23,0.3)", background: "rgba(186,117,23,0.08)",
                    fontSize: 11, color: "#BA7517", textAlign: "center" }}>
                  7 threats confirmed — passing to Investigate agent
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSection2 && (
          <motion.div key="mitre"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}>
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
              letterSpacing: "0.06em", marginBottom: 8 }}>MITRE ATT&CK techniques</p>
            {MITRE_TAGS.map((t) => (
              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 6,
                padding: "3px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
                <span style={{ fontSize: 10, fontFamily: "monospace", color: "#BA7517",
                  background: "#2a1d0a", padding: "1px 5px", borderRadius: 4, flexShrink: 0 }}>
                  {t.id}
                </span>
                <span style={{ fontSize: 10, color: "#9ca3af", flex: 1 }}>{t.name}</span>
                <span style={{ fontSize: 10, color: "#6b7280", flexShrink: 0 }}>{t.tactic}</span>
                <span style={{ fontSize: 10, color: "#fff", fontWeight: 500, minWidth: 12,
                  textAlign: "right", flexShrink: 0 }}>{t.count}</span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSection2 && (
          <motion.div key="intel-origins"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.4 }}>
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
              letterSpacing: "0.06em", marginBottom: 8 }}>Threat intelligence origins</p>
            {THREAT_INTEL_ORIGINS.map((origin) => (
              <div key={origin.country} style={{ display: "flex", justifyContent: "space-between",
                alignItems: "center", padding: "4px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
                <span style={{ fontSize: 11, color: "#9ca3af" }}>{origin.country}</span>
                <span style={{ fontSize: 10, color: "#6b7280", flex: 1, textAlign: "center" }}>{origin.type}</span>
                <span style={{ fontSize: 11, fontWeight: 500, color: "#E24B4A",
                  background: "#2d1212", padding: "1px 6px", borderRadius: 4 }}>
                  {origin.iocs} IOC{origin.iocs > 1 ? "s" : ""}
                </span>
              </div>
            ))}
            <p style={{ fontSize: 10, color: "#4b5563", marginTop: 6 }}>
              Sourced from COGNNA research + 3 global threat feeds
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {showSection3 && <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />}

      <AnimatePresence>
        {showSection3 && (
          <motion.div key="feed"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.5 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Detection feed
              </p>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, color: "#1D9E75" }}>
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#1D9E75",
                  animation: "agentPulse 1.4s ease-in-out infinite" }} />
                Live
              </span>
            </div>
            <div style={{ overflow: "hidden", maxHeight: 148 }}>
              <div style={{ animation: "detectScroll 12s linear infinite", animationDelay: "5.4s" }}>
                {[...DETECT_FEED, ...DETECT_FEED].map((ev, i) => {
                  const s = SEV_STYLES[ev.sev];
                  return (
                    <motion.div key={i}
                      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: (i % DETECT_FEED.length) * 0.9 }}
                      style={{ display: "flex", alignItems: "center", gap: 6,
                        padding: "5px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}
                    >
                      <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 5px",
                        borderRadius: 4, background: s.bg, color: s.color, flexShrink: 0 }}>
                        {ev.sev}
                      </span>
                      <span style={{ fontSize: 11, color: "#9ca3af", flex: 1 }}>{ev.text}</span>
                      <span style={{ fontSize: 9, color: "#4b5563", fontFamily: "monospace", flexShrink: 0 }}>{ev.mitre}</span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {showSection4 && <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />}

      <AnimatePresence>
        {showSection4 && (
          <motion.div key="funnel"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}>
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
              letterSpacing: "0.06em", marginBottom: 8 }}>Noise reduction</p>
            {FUNNEL_ROWS.map((row, i) => (
              <FunnelRow key={row.label} {...row} show={showSection4} rowDelay={i * 0.15} />
            ))}
            <AnimatePresence>
              {showNoiseStat && (
                <>
                  <motion.p key="noisestat"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
                    style={{ fontSize: 11, color: "#BA7517", textAlign: "center", marginTop: 10 }}>
                    99.9% noise filtered — only real threats reach your analysts
                  </motion.p>
                  <motion.div key="autotuning"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.4 }}
                    style={{ marginTop: 8, padding: "6px 10px", borderRadius: 8,
                      border: "1px solid rgba(29,158,117,0.25)", background: "rgba(29,158,117,0.06)",
                      fontSize: 11, color: "#1D9E75" }}>
                    <span style={{ fontWeight: 600 }}>AI auto-tuning active</span>
                    {" — "}3 rules adjusted this session · false positive rate ↓ 14%
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

function Stage3({ session, onNext }: { session: SessionConfig; onNext: () => void }) {
  const logLines      = buildLogLines(session.assets);
  const assetCount    = session.assetCount;
  const eventTimeline = buildEventTimeline(session);
  const metricsConfig = [
    { label: "Events Collected",   target: 12847      },
    { label: "Logs Correlated",    target: 3291       },
    { label: "Threats Identified", target: 7          },
    { label: "Assets Reporting",   target: assetCount },
  ];

  const [lines, setLines]               = useState<string[]>([]);
  const [showMetrics, setShowMetrics]   = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [showPassingLine, setShowPassingLine] = useState(false);

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      if (i < logLines.length) {
        setLines((prev) => [...prev, logLines[i]]);
        if (i === 4) setShowMetrics(true);
        if (i === logLines.length - 1) {
          setTimeout(() => setShowPassingLine(true), 300);
          setTimeout(() => setShowTimeline(true), 600);
        }
        i++;
      } else {
        clearInterval(id);
      }
    }, 600);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ctaReady = lines.length >= 5;

  return (
    <motion.div key="s3" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="flex h-full">
      <div className="flex-1 px-10 py-10 overflow-y-auto border-r border-white/5">
        <p className="text-xs font-semibold text-blue-400 tracking-widest uppercase mb-2">STEP 3 OF 7</p>
        <h1 className="text-2xl font-bold text-white mb-1">Analyzing Security Events & Logs</h1>
        <p className="text-slate-400 text-sm mb-8">COGNNA is collecting and correlating security telemetry across your environment.</p>

        {/* Terminal */}
        <div className="bg-black/50 border border-white/8 rounded-xl p-5 font-mono text-xs min-h-[160px] space-y-1.5">
          {lines.map((line, i) => (
            <motion.p key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="text-green-400">
              {line}
            </motion.p>
          ))}
          {lines.length < logLines.length && <span className="text-green-500/50 animate-pulse">▮</span>}
        </div>

        {/* Detect agent passing line */}
        <AnimatePresence>
          {showPassingLine && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              style={{ fontFamily: "monospace", fontSize: 12, color: "#888", margin: "8px 0" }}
            >
              Detect agent complete — passing 7 flagged events to Investigate agent
            </motion.p>
          )}
        </AnimatePresence>

        {/* Metrics with countUp */}
        <AnimatePresence>
          {showMetrics && (
            <motion.div key="metrics" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-3 mt-6">
              {metricsConfig.map((m, i) => (
                <motion.div key={m.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                  <MetricCard label={m.label} target={m.target} start={showMetrics} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live event timeline */}
        <AnimatePresence>
          {showTimeline && (
            <motion.div key="timeline" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-xl bg-white/3 border border-white/8 overflow-hidden">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 pt-3 pb-2">Live Event Feed</p>
              <div className="divide-y divide-white/5">
                {eventTimeline.map((ev, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.15 }}
                    className="flex items-start gap-3 px-4 py-2.5"
                  >
                    <span className="text-[10px] text-slate-600 font-mono shrink-0 pt-0.5 w-16">{ev.ago}</span>
                    <span className="text-xs text-slate-400 flex-1">{ev.text}</span>
                    <span style={{
                      fontSize: 9, fontWeight: 600, padding: "1px 5px", borderRadius: 4, flexShrink: 0,
                      background: ev.vector === "Cloud" ? "#0e1e30" : ev.vector === "Email" ? "#1a0e30" :
                                  ev.vector === "Identity" ? "#2a1d0a" : "rgba(255,255,255,0.05)",
                      color: ev.vector === "Cloud" ? "#378ADD" : ev.vector === "Email" ? "#a78bfa" :
                             ev.vector === "Identity" ? "#BA7517" : "#6b7280",
                    }}>
                      {ev.vector}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8">
          <button
            onClick={onNext}
            disabled={!ctaReady}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all disabled:opacity-40 flex items-center gap-2"
          >
            Start Threat Analysis
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="w-2/5 shrink-0 overflow-hidden">
        <DetectPanel
          linesCount={lines.length}
          showPassingLine={showPassingLine}
          showMetrics={showMetrics}
          showTimeline={showTimeline}
        />
      </div>
    </motion.div>
  );
}

// ── Stage 4: Incident Response ───────────────────────────────────────────────

const INVESTIGATE_LOG = [
  { step: 0, text: "Alert triaged — severity CRITICAL" },
  { step: 1, text: "Correlating 127 related events across 4 assets" },
  { step: 2, text: "IOC match confirmed — C2 beacon (185.x.x.x)" },
  { step: 3, text: "Case #IR-2024-0147 created — 7 incidents linked" },
];

const ATTACK_STORYLINE = [
  { phase: "Initial Access",   detail: "Phishing email → credential harvest",  color: "#a78bfa", mitre: "T1566" },
  { phase: "Execution",        detail: "Malicious macro launched svchost.exe",  color: "#f87171", mitre: "T1059" },
  { phase: "Lateral Movement", detail: "Pass-the-hash — 3 hops to SRV-PAYROLL",color: "#fbbf24", mitre: "T1021" },
  { phase: "C2",               detail: "Beaconing to 185.x.x.x every 60s",     color: "#f97316", mitre: "T1071" },
  { phase: "Exfiltration",     detail: "2.3 GB staged to cloud storage",        color: "#E24B4A", mitre: "T1537" },
];

const THREAT_CLUSTERS = [
  { id: "CLU-001", label: "Credential Theft Campaign", alerts: 4, assets: ["DESKTOP-SRV03", "SRV-PAYROLL"], severity: "CRITICAL" },
  { id: "CLU-002", label: "C2 Beacon Activity",        alerts: 2, assets: ["DESKTOP-SRV03"],               severity: "HIGH"     },
  { id: "CLU-003", label: "Data Staging",              alerts: 1, assets: ["AWS S3"],                      severity: "HIGH"     },
];

function computeAssetReportingCount(selected: string[]): number {
  if (selected.length === 0) return 328;
  return ASSET_ROWS.reduce((sum, row) => {
    const active = row.ids.filter(id => selected.includes(id));
    return sum + active.reduce((s, id) => s + (row.totals[id] ?? 0), 0);
  }, 0);
}

// ── Session config: derives personalised data from Stage 1 + Stage 2 inputs ──

interface SessionConfig {
  industry: string;
  orgSize: string;
  title: string;
  mainGoal: string[];
  assets: string[];
  primaryAsset: string;
  cloudService: string;
  hasCloud: boolean;
  hasEndpoint: boolean;
  hasLinux: boolean;
  hasAD: boolean;
  hasDNS: boolean;
  hasSaaS: boolean;
  hasFirewall: boolean;
  assetCount: number;
}

function buildSessionConfig(
  answers: { industry: string; orgSize: string; title: string; mainGoal: string[] },
  selectedAssets: string[]
): SessionConfig {
  const hasWindows  = selectedAssets.includes("windows");
  const hasLinux    = selectedAssets.includes("linux");
  const hasAWS      = selectedAssets.includes("aws");
  const hasAzure    = selectedAssets.includes("azure");
  const hasCloud    = hasAWS || hasAzure;
  const hasAD       = selectedAssets.some(id => ["ad", "dc"].includes(id));
  const hasDNS      = selectedAssets.includes("dns");
  const hasSaaS     = selectedAssets.includes("saas");
  const hasFirewall = selectedAssets.includes("firewall");
  const hasEndpoint = hasWindows || selectedAssets.includes("mac") || hasLinux;

  const primaryAsset = hasWindows ? "DESKTOP-SRV03"
    : hasLinux  ? "linux-srv-02"
    : hasAWS    ? "AWS EC2 i-04f"
    : hasAzure  ? "azure-vm-prod-01"
    : hasAD     ? "DC-PROD-01"
    : "INTERNAL-HOST";

  const cloudService = hasAWS ? "AWS S3" : hasAzure ? "Azure Blob" : "cloud storage";

  return {
    industry: answers.industry,
    orgSize:  answers.orgSize,
    title:    answers.title,
    mainGoal: answers.mainGoal,
    assets:   selectedAssets,
    primaryAsset,
    cloudService,
    hasCloud,
    hasEndpoint,
    hasLinux,
    hasAD,
    hasDNS,
    hasSaaS,
    hasFirewall,
    assetCount: computeAssetReportingCount(selectedAssets),
  };
}

function buildEventTimeline(session: SessionConfig) {
  const { primaryAsset, cloudService, hasDNS, hasFirewall, hasAD } = session;
  return [
    {
      ago: "1 min ago",
      text: hasDNS ? `DNS anomaly detected on ${primaryAsset}` : `Network scan detected from ${primaryAsset}`,
      vector: "Network",
    },
    {
      ago: "3 min ago",
      text: hasAD ? "Auth spike — 47 failed logins from 10.0.0.88" : "Brute force — 47 failed authentication requests",
      vector: "Identity",
    },
    {
      ago: "5 min ago",
      text: hasFirewall ? "Firewall blocked outbound to 185.x.x.x (C2 beacon)" : "Outbound C2 beacon detected — 185.x.x.x",
      vector: "Network",
    },
    {
      ago: "7 min ago",
      text: `${cloudService} exfil attempt — 2.3 GB unusual egress`,
      vector: "Cloud",
    },
    {
      ago: "9 min ago",
      text: "Phishing email bypassed filter — malicious link opened",
      vector: "Email",
    },
    {
      ago: "12 min ago",
      text: `Lateral movement detected — 3 hops across subnet from ${primaryAsset}`,
      vector: "Endpoint",
    },
  ];
}

function buildAttackData(session: SessionConfig) {
  const { primaryAsset, cloudService, hasCloud, hasAD } = session;

  const storyline = [
    { phase: "Initial Access",   detail: "Phishing email → credential harvest",                        color: "#a78bfa", mitre: "T1566" },
    { phase: "Execution",        detail: `Malicious macro launched svchost.exe on ${primaryAsset}`,    color: "#f87171", mitre: "T1059" },
    { phase: "Lateral Movement", detail: "Pass-the-hash — 3 hops to SRV-PAYROLL",                      color: "#fbbf24", mitre: "T1021" },
    { phase: "C2",               detail: "Beaconing to 185.x.x.x every 60s",                           color: "#f97316", mitre: "T1071" },
    { phase: "Exfiltration",     detail: `2.3 GB staged to ${cloudService}`,                            color: "#E24B4A", mitre: "T1537" },
  ];

  const clusters = [
    { id: "CLU-001", label: "Credential Theft Campaign", alerts: 4, assets: [primaryAsset, "SRV-PAYROLL"], severity: "CRITICAL" },
    { id: "CLU-002", label: "C2 Beacon Activity",        alerts: 2, assets: [primaryAsset],                severity: "HIGH"     },
    ...(hasCloud ? [{ id: "CLU-003", label: "Data Staging", alerts: 1, assets: [cloudService.replace(/ /g, "-")], severity: "HIGH" }] : []),
  ];

  const respondActions = [
    { step: 4, text: `${primaryAsset} isolated from network` },
    { step: 5, text: "Outbound 185.x.x.x blocked on firewall" },
    { step: 5, text: "Compromised credentials reset (3 accounts)" },
    { step: 6, text: "Root cause: CVE-2024-1234 — patch applied" },
    { step: 6, text: "Incident closed — MTTR: 4m 12s" },
  ];

  void hasAD;

  return { storyline, clusters, respondActions };
}

const EVIDENCE_ITEMS = [
  // Endpoint
  { label: "Source IP",       value: "10.0.0.88",           step: 1, layer: "Endpoint" },
  { label: "File hash",       value: "d41d8cd98f00b204…",   step: 1, layer: "Endpoint" },
  { label: "Process",         value: "svchost.exe (PID 4)", step: 2, layer: "Endpoint" },
  { label: "Lateral hops",    value: "3 hops detected",     step: 2, layer: "Network"  },
  { label: "MITRE tactic",    value: "T1021 — Lateral Mvmt",step: 3, layer: "Endpoint" },
  // NEW — Cloud, Memory, Email, Sandbox
  { label: "Cloud artifact",  value: "S3 PUT — 2.3 GB egress",step: 2, layer: "Cloud"  },
  { label: "Memory artifact", value: "Injected DLL in lsass",  step: 3, layer: "Memory" },
  { label: "Email artifact",  value: "Phishing lure (SHA match)",step: 1, layer: "Email" },
  { label: "Sandbox verdict", value: "MALICIOUS — score 94/100", step: 3, layer: "Sandbox"},
];

const PLAYBOOK = {
  name: "Ransomware Containment",
  version: "v2.1",
  steps: ["Isolate endpoint", "Block C2 traffic", "Reset credentials", "Patch CVE", "Close case"],
};

const AI_RECOMMENDATION = {
  action: "Immediate isolation — lateral movement confirmed",
  confidence: 94,
  rationale: "3-hop spread detected · C2 beacon active · credentials at risk",
};

const FEEDBACK_LOOP = [
  { tool: "CrowdStrike EDR",   action: "IOC blocklist updated — 185.x.x.x added" },
  { tool: "Palo Alto FW",      action: "Outbound rule created — port 443 to C2 blocked" },
  { tool: "Microsoft Sentinel",action: "Correlation search added — lateral mvmt pattern" },
];

const RESPOND_ACTIONS = [
  { step: 4, text: "DESKTOP-SRV03 isolated from network" },
  { step: 5, text: "Outbound 185.x.x.x blocked on firewall" },
  { step: 5, text: "Compromised credentials reset (3 accounts)" },
  { step: 6, text: "Root cause: CVE-2024-1234 — patch applied" },
  { step: 6, text: "Incident closed — MTTR: 4m 12s" },
];

function AgentActivityPanel({ activeStep, phase = "investigate", attackStoryline: attackStorylineProp, threatClusters: threatClustersProp, respondActions: respondActionsProp }: {
  activeStep: number;
  phase?: "investigate" | "respond";
  attackStoryline?: typeof ATTACK_STORYLINE;
  threatClusters?: typeof THREAT_CLUSTERS;
  respondActions?: typeof RESPOND_ACTIONS;
}) {
  const attackStoryline = attackStorylineProp ?? ATTACK_STORYLINE;
  const threatClusters  = threatClustersProp  ?? THREAT_CLUSTERS;
  const respondActions  = respondActionsProp  ?? RESPOND_ACTIONS;
  const investigateDone = activeStep >= 4;

  return (
    <div style={{ background: "#0d1117", height: "100%", overflowY: "auto", padding: 16 }}>

      {/* Investigate agent header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: "#D85A30" }}>Investigate agent</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11,
          color: investigateDone ? "#1D9E75" : "#D85A30" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%",
            background: investigateDone ? "#1D9E75" : "#D85A30",
            animation: investigateDone ? "none" : "agentPulse 1.4s ease-in-out infinite" }} />
          {investigateDone ? "Complete" : "Running"}
        </span>
      </div>
      <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />

      {/* Case building log */}
      <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
        Case building
      </p>
      {INVESTIGATE_LOG.map((item) => (
        <AnimatePresence key={item.step}>
          {activeStep >= item.step && (
            <motion.div
              initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "4px 0",
                borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}
            >
              <span style={{ color: "#1D9E75", fontSize: 10, marginTop: 2, flexShrink: 0 }}>✓</span>
              <span style={{ fontSize: 11, color: "#9ca3af" }}>{item.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      ))}

      {/* Evidence */}
      <AnimatePresence>
        {activeStep >= 1 && (
          <motion.div key="evidence" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
              Evidence collected
            </p>
            {EVIDENCE_ITEMS.filter((e) => activeStep >= e.step).map((ev) => (
              <motion.div key={ev.label}
                initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "3px 0" }}
              >
                <span style={{ fontSize: 10, color: "#6b7280" }}>{ev.label}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{
                    fontSize: 9, padding: "1px 4px", borderRadius: 3, fontWeight: 600,
                    color: ev.layer === "Cloud" ? "#378ADD" : ev.layer === "Memory" ? "#a78bfa" :
                           ev.layer === "Email" ? "#c084fc" : ev.layer === "Sandbox" ? "#f97316" :
                           ev.layer === "Network" ? "#4ade80" : "#6b7280",
                    background: ev.layer === "Cloud" ? "#0e1e30" : ev.layer === "Memory" ? "#1a0e30" :
                                ev.layer === "Email" ? "#1a0e30" : ev.layer === "Sandbox" ? "#1c1007" :
                                ev.layer === "Network" ? "#0d2010" : "rgba(255,255,255,0.05)",
                  }}>
                    {ev.layer}
                  </span>
                  <span style={{ fontSize: 10, fontFamily: "monospace", color: "#9ca3af" }}>{ev.value}</span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attack Visual Storyline */}
      <AnimatePresence>
        {activeStep >= 3 && (
          <motion.div key="storyline" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}>
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
              letterSpacing: "0.06em", marginBottom: 10 }}>Attack visual storyline</p>
            <div style={{ position: "relative" }}>
              {attackStoryline.map((stage, i) => (
                <div key={stage.phase} style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
                  {/* Connector line */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: stage.color, flexShrink: 0 }} />
                    {i < attackStoryline.length - 1 && (
                      <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.08)", margin: "2px 0" }} />
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: stage.color }}>{stage.phase}</span>
                      <span style={{ fontSize: 9, fontFamily: "monospace", color: "#4b5563" }}>{stage.mitre}</span>
                    </div>
                    <span style={{ fontSize: 10, color: "#6b7280" }}>{stage.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Threat Clustering */}
      <AnimatePresence>
        {activeStep >= 3 && (
          <motion.div key="clusters" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}>
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Threat clustering
              </p>
              <span style={{ fontSize: 10, color: "#1D9E75" }}>7 alerts → 3 clusters</span>
            </div>
            {threatClusters.map((cluster) => (
              <div key={cluster.id} style={{ padding: "5px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: "#9ca3af" }}>{cluster.label}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 600, padding: "1px 5px", borderRadius: 4,
                    color: cluster.severity === "CRITICAL" ? "#E24B4A" : "#BA7517",
                    background: cluster.severity === "CRITICAL" ? "#2d1212" : "#2a1d0a",
                  }}>
                    {cluster.severity}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
                  <span style={{ fontSize: 9, color: "#4b5563" }}>{cluster.assets.join(", ")}</span>
                  <span style={{ fontSize: 9, color: "#4b5563" }}>{cluster.alerts} alerts</span>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Handoff */}
      <AnimatePresence>
        {phase === "respond" && (
          <motion.div key="handoff" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ margin: "12px 0", padding: "6px 10px", borderRadius: 8,
              border: "1px solid rgba(216,90,48,0.3)", background: "rgba(216,90,48,0.08)",
              fontSize: 11, color: "#D85A30", textAlign: "center" }}>
            Case #IR-2024-0147 → Respond agent
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Recommendation */}
      <AnimatePresence>
        {phase === "respond" && (
          <motion.div key="ai-rec" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
              letterSpacing: "0.06em", marginBottom: 8 }}>AI recommendation</p>
            <div style={{ padding: "8px 10px", borderRadius: 8,
              border: "1px solid rgba(163,45,45,0.3)", background: "rgba(163,45,45,0.06)",
              marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: "#f87171", fontWeight: 600 }}>{AI_RECOMMENDATION.action}</span>
                <span style={{ fontSize: 10, color: "#1D9E75", fontWeight: 600 }}>
                  {AI_RECOMMENDATION.confidence}% confidence
                </span>
              </div>
              <span style={{ fontSize: 10, color: "#6b7280" }}>{AI_RECOMMENDATION.rationale}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Respond agent */}
      <AnimatePresence>
        {phase === "respond" && (
          <motion.div key="respond" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: "#A32D2D" }}>Respond agent</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11,
                color: activeStep >= 6 ? "#1D9E75" : "#A32D2D" }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%",
                  background: activeStep >= 6 ? "#1D9E75" : "#A32D2D",
                  animation: activeStep >= 6 ? "none" : "agentPulse 1.4s ease-in-out infinite" }} />
                {activeStep >= 6 ? "Complete" : "Running"}
              </span>
            </div>
            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Containment & remediation
              </p>
              <span style={{ fontSize: 9, color: "#A32D2D", fontFamily: "monospace" }}>
                {PLAYBOOK.name} {PLAYBOOK.version}
              </span>
            </div>
            {respondActions.filter((a) => activeStep >= a.step).map((action, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "4px 0",
                  borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}
              >
                <span style={{ color: "#1D9E75", fontSize: 10, marginTop: 2, flexShrink: 0 }}>✓</span>
                <span style={{ fontSize: 11, color: "#9ca3af" }}>{action.text}</span>
              </motion.div>
            ))}
            <AnimatePresence>
              {activeStep >= 6 && (
                <motion.div key="resolved" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  style={{ marginTop: 12, padding: "6px 10px", borderRadius: 8,
                    border: "1px solid rgba(29,158,117,0.3)", background: "rgba(29,158,117,0.08)",
                    fontSize: 11, color: "#1D9E75", textAlign: "center" }}>
                  Incident resolved · MTTR: 4m 12s
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

const TIMELINE = [
  "Alert Generated",
  "AI Correlation",
  "Threat Validation",
  "Case Created",
  "Asset Isolated",
  "Root Cause Analysis",
  "Resolution",
];

function Stage4({
  expanded,
  setExpanded,
  onNext,
  session,
}: {
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  onNext: () => void;
  session: SessionConfig;
}) {
  const { storyline: attackStoryline, clusters: threatClusters, respondActions } = buildAttackData(session);
  void respondActions;
  const [activeStep, setActiveStep] = useState(0);
  const fpCount   = useCountUp(3, 800, activeStep >= 4);
  const realCount = useCountUp(7, 800, activeStep >= 4);

  useEffect(() => {
    const id = setInterval(() => {
      setActiveStep((s) => {
        if (s >= TIMELINE.length - 1) { clearInterval(id); return s; }
        return s + 1;
      });
    }, 900);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div key="s4" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="flex h-full">
      <div className="flex-1 px-10 py-10 overflow-y-auto border-r border-white/5">
      <p className="text-xs font-semibold text-red-400 tracking-widest uppercase mb-2">STEP 4 OF 7</p>
      <h1 className="text-2xl font-bold text-white mb-1">Investigating Detected Threats</h1>
      <p className="text-slate-400 text-sm mb-8">Investigate agent correlating evidence and reconstructing the attack timeline.</p>

      {/* Animated pipeline */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-5">Incident Pipeline</p>

        {/* Group A — Investigate agent (steps 0–3) */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <p style={{ fontSize: 11, fontWeight: 500, transition: "color 0.3s",
              color: activeStep < 4 ? "#D85A30" : "#666" }}>
              Investigate agent
            </p>
            {activeStep < 4 && (
              <span style={{ fontSize: 9, color: "#D85A30", fontFamily: "monospace" }}>hunting active</span>
            )}
          </div>
          <div className="flex flex-wrap gap-y-6">
            {TIMELINE.slice(0, 4).map((step, i) => {
              const done    = i < activeStep;
              const current = i === activeStep;
              return (
                <div key={step} className="flex items-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="relative flex items-center justify-center w-8 h-8">
                      {current && (
                        <motion.div
                          className="absolute inset-0 rounded-full border-2 border-blue-400/50"
                          animate={{ scale: [1, 1.6, 1], opacity: [0.8, 0, 0.8] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        />
                      )}
                      <motion.div
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: i * 0.1 }}
                        className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
                          done    ? "bg-green-500 border-green-400"
                          : current ? "bg-blue-600 border-blue-400"
                          : "bg-white/5 border-white/15"
                        }`}
                      >
                        {done    && <Check className="w-3.5 h-3.5 text-white" />}
                        {current && <div className="w-2 h-2 rounded-full bg-white" />}
                        {!done && !current && <div className="w-1.5 h-1.5 rounded-full bg-white/20" />}
                      </motion.div>
                    </div>
                    <span className={`text-[10px] font-medium text-center leading-tight max-w-[60px] transition-colors duration-500 ${
                      done ? "text-green-400" : current ? "text-blue-300" : "text-slate-600"
                    }`}>
                      {step}
                    </span>
                  </div>
                  {i < 3 && (
                    <div
                      className="w-5 h-px mx-1 mb-5 transition-colors duration-700"
                      style={{ backgroundColor: i < activeStep ? "rgba(74,222,128,0.5)" : "rgba(255,255,255,0.08)" }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Outcome cards — reveal at step 4 */}
      <AnimatePresence>
        {activeStep >= 4 && (
          <motion.div key="outcomes" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-4 mb-6">
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
              className="p-5 rounded-xl border border-amber-500/20 bg-amber-500/5">
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-2">False Positives</p>
              <p className="text-2xl font-bold text-white mb-1">{fpCount}</p>
              <p className="text-xs text-amber-300/70">alerts safely closed</p>
              <p className="text-xs text-slate-500 mt-2">Internal administrative activity detected</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}
              className="p-5 rounded-xl border border-red-500/20 bg-red-500/5">
              <p className="text-xs font-semibold text-red-400 uppercase tracking-wide mb-2">Real Incidents</p>
              <p className="text-2xl font-bold text-white mb-1">{realCount}</p>
              <p className="text-xs text-red-300/70">threats escalated</p>
              <p className="text-xs text-slate-500 mt-2">Digital forensic investigation initiated</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Investigate toggle */}
      <div className="mb-8">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 font-medium transition-colors"
        >
          <AlertTriangle className="w-4 h-4" />
          {expanded ? "Hide" : "Investigate"} Incident Details
          <ChevronRight className={`w-4 h-4 transition-transform ${expanded ? "rotate-90" : ""}`} />
        </button>
        <AnimatePresence>
          {expanded && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="mt-3 p-4 rounded-xl bg-red-500/5 border border-red-500/15 space-y-3 text-xs font-mono">

                {/* MITRE-mapped attack timeline */}
                <p className="text-slate-400 font-sans font-semibold text-[11px] uppercase tracking-wide mb-1">
                  Attack Timeline (MITRE ATT&amp;CK)
                </p>
                {attackStoryline.map((s) => (
                  <div key={s.phase} className="flex items-start gap-2">
                    <span style={{ fontSize: 9, fontWeight: 600, padding: "1px 5px", borderRadius: 4,
                      color: s.color, background: `${s.color}20`, flexShrink: 0, marginTop: 1 }}>
                      {s.mitre}
                    </span>
                    <div>
                      <span style={{ color: s.color, fontSize: 11, fontWeight: 600 }}>{s.phase}: </span>
                      <span className="text-white">{s.detail}</span>
                    </div>
                  </div>
                ))}

                {/* Summary rows */}
                <div className="border-t border-white/5 pt-3 space-y-1">
                  <p className="text-red-300">Compromised Asset: <span className="text-white">{session.primaryAsset}</span></p>
                  <p className="text-amber-300">Scope: <span className="text-white">3 assets affected, 1 campaign identified</span></p>
                  <p className="text-blue-300">Artifacts: <span className="text-white">Endpoint · Cloud · Memory · Email · Sandbox</span></p>
                  <p className="text-green-300">Root Cause: <span className="text-white">CVE-2024-1234 exploited via phishing lure</span></p>
                </div>

                <p style={{ fontSize: 11, color: "#999", marginTop: 12, borderTop: "0.5px solid #333", paddingTop: 8 }}>
                  Case built by Investigate agent in 87s · 9 artifacts correlated · evidence trail attached
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={onNext}
        className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all flex items-center gap-2"
      >
        Proceed to Response
        <ArrowRight className="w-4 h-4" />
      </button>
      </div>

      <div className="w-2/5 shrink-0 overflow-hidden">
        <AgentActivityPanel activeStep={activeStep} phase="investigate" attackStoryline={attackStoryline} threatClusters={threatClusters} />
      </div>
    </motion.div>
  );
}

// ── Stage 5: Respond ─────────────────────────────────────────────────────────

function Stage5Respond({ onNext, primaryAsset }: { onNext: () => void; primaryAsset: string }) {
  const respondActions = [
    { step: 4, text: `${primaryAsset} isolated from network` },
    { step: 5, text: "Outbound 185.x.x.x blocked on firewall" },
    { step: 5, text: "Compromised credentials reset (3 accounts)" },
    { step: 6, text: "Root cause: CVE-2024-1234 — patch applied" },
    { step: 6, text: "Incident closed — MTTR: 4m 12s" },
  ];
  const [activeStep, setActiveStep] = useState(4);

  useEffect(() => {
    const id = setInterval(() => {
      setActiveStep((s) => { if (s >= 7) { clearInterval(id); return s; } return s + 1; });
    }, 1100);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div key="s4r" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="flex h-full">
      <div className="flex-1 px-10 py-10 overflow-y-auto border-r border-white/5">
        <p className="text-xs font-semibold text-red-400 tracking-widest uppercase mb-2">STEP 5 OF 7</p>
        <h1 className="text-2xl font-bold text-white mb-1">Containing & Remediating the Incident</h1>
        <p className="text-slate-400 text-sm mb-8">
          Respond agent executing automated containment based on investigation findings.
        </p>

        {/* Response Pipeline */}
        <div className="mb-6">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Response Pipeline</p>
            <span style={{ fontSize: 11, fontWeight: 500,
              color: activeStep >= 7 ? "#1D9E75" : "#A32D2D" }}>Respond agent</span>
          </div>
          <div className="flex flex-wrap gap-y-6">
            {TIMELINE.slice(4).map((step, i) => {
              const absIdx = i + 4;
              const done = absIdx < activeStep;
              const current = absIdx === activeStep;
              return (
                <div key={step} className="flex items-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="relative flex items-center justify-center w-8 h-8">
                      {current && (
                        <motion.div
                          className="absolute inset-0 rounded-full border-2 border-red-400/50"
                          animate={{ scale: [1, 1.6, 1], opacity: [0.8, 0, 0.8] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        />
                      )}
                      <motion.div
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: i * 0.1 }}
                        className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
                          done ? "bg-green-500 border-green-400"
                          : current ? "bg-red-700 border-red-400"
                          : "bg-white/5 border-white/15"
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5 text-white" />}
                        {current && <div className="w-2 h-2 rounded-full bg-white" />}
                        {!done && !current && <div className="w-1.5 h-1.5 rounded-full bg-white/20" />}
                      </motion.div>
                    </div>
                    <span className={`text-[10px] font-medium text-center leading-tight max-w-[60px] transition-colors duration-500 ${
                      done ? "text-green-400" : current ? "text-red-300" : "text-slate-600"
                    }`}>
                      {step}
                    </span>
                  </div>
                  {i < 2 && (
                    <div
                      className="w-5 h-px mx-1 mb-5 transition-colors duration-700"
                      style={{ backgroundColor: absIdx < activeStep ? "rgba(74,222,128,0.5)" : "rgba(255,255,255,0.08)" }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Case reference badge */}
        <div style={{ padding: "8px 12px", borderRadius: 8, marginBottom: 16,
          border: "1px solid rgba(216,90,48,0.2)", background: "rgba(216,90,48,0.06)",
          fontSize: 12, color: "#D85A30" }}>
          Case #IR-2024-0147 · 7 threats confirmed · MTTR target: &lt;5m
        </div>

        {/* Resolution card */}
        <AnimatePresence>
          {activeStep >= 7 && (
            <motion.div key="resolved-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl border border-green-500/20 bg-green-500/5 mb-6">
              <p className="text-xs font-semibold text-green-400 uppercase tracking-wide mb-1">Incident Resolved</p>
              <p className="text-lg font-bold text-white">MTTR: 4m 12s</p>
              <p className="text-xs text-green-300/70">All containment actions completed · Posture updated</p>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={onNext}
          className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all flex items-center gap-2"
        >
          See What Your AI Found →
        </button>
      </div>

      <div className="w-2/5 shrink-0 overflow-hidden">
        <AgentActivityPanel activeStep={activeStep} phase="respond" respondActions={respondActions} />
      </div>
    </motion.div>
  );
}

// ── Stage 6: SOC Dashboard ───────────────────────────────────────────────────

const COGNNA_RISK_SCORE = { value: 72, trend: "+8 pts this week", industryAvg: 65 };

const SOC_KPIS = [
  { label: "MTTD",            value: "8.2s",   sub: "mean time to detect"  },
  { label: "MTTR",            value: "4m 12s", sub: "mean time to respond" },
  { label: "Alert Accuracy",  value: "94%",    sub: "precision rate"       },
  { label: "Automation Rate", value: "73%",    sub: "actions automated"    },
];

const AI_REPORT_RECS = [
  { priority: "CRITICAL", label: "Patch CVE-2024-1234",              detail: "3 unpatched endpoints still exposed",        color: "#E24B4A" },
  { priority: "HIGH",     label: "Enable MFA on privileged accounts", detail: "12 admin accounts without MFA detected",    color: "#BA7517" },
  { priority: "MEDIUM",   label: "Review AWS S3 bucket permissions",  detail: "2 buckets with public read access detected", color: "#534AB7" },
];

const COMPLIANCE_FRAMEWORKS = [
  { label: "NCA ECC",   pct: 72, color: "#1D9E75" },
  { label: "SAMA CSF",  pct: 68, color: "#1D9E75" },
  { label: "ISO 27001", pct: 55, color: "#BA7517" },
  { label: "PCI DSS",   pct: 80, color: "#1D9E75" },
];

const SOC_METRICS = [
  { label: "Assets Monitored",   value: "2,180", icon: Server,   color: "text-blue-400"  },
  { label: "Incidents Resolved", value: "29",    icon: Monitor,  color: "text-green-400" },
  { label: "Threats Detected",   value: "7",     icon: Activity, color: "text-red-400"   },
  { label: "False Positives",    value: "3",     icon: Layers,   color: "text-amber-400" },
];

function Stage5({ industry, onComplete }: { industry: string; onComplete: () => void }) {
  const shadow = SHADOW_SOC[industry] ?? SHADOW_SOC["Technology"];

  return (
    <motion.div key="s5" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="px-10 py-10 max-w-2xl h-full overflow-y-auto">
      <div className="mb-4">
        <AgentBadge label="Report agent — output ready" color="#534AB7" bg="#EEEDFE" border="#3C3489" pulse={false} />
      </div>
      <p className="text-xs font-semibold text-green-400 tracking-widest uppercase mb-2">YOUR SOC IS ACTIVE</p>
      <h1 className="text-2xl font-bold text-white mb-1">Your SOC Caught 7 Threats in the Last 24 Hours</h1>
      <p className="text-slate-400 text-sm mb-6">Here's a snapshot of what COGNNA found in organizations like yours.</p>

      {/* COGNNA Risk Score */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="p-5 rounded-xl bg-white/3 border border-white/8 mb-4">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">COGNNA Risk Score</p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <span style={{ fontSize: 36, fontWeight: 700, color: "#BA7517", lineHeight: 1 }}>
                {COGNNA_RISK_SCORE.value}
              </span>
              <span style={{ fontSize: 14, color: "#4b5563" }}>/100</span>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <span style={{ display: "block", fontSize: 11, color: "#1D9E75", fontWeight: 600, marginBottom: 4 }}>
              ↑ {COGNNA_RISK_SCORE.trend}
            </span>
            <span style={{ fontSize: 10, color: "#4b5563" }}>
              Industry avg: {COGNNA_RISK_SCORE.industryAvg}
            </span>
          </div>
        </div>
      </motion.div>

      {/* SecOps KPIs */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-4 gap-2 mb-4">
        {SOC_KPIS.map((kpi) => (
          <div key={kpi.label} className="p-3 rounded-xl bg-white/3 border border-white/8 text-center">
            <p style={{ fontSize: 10, color: "#6b7280", marginBottom: 4 }}>{kpi.label}</p>
            <p style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{kpi.value}</p>
            <p style={{ fontSize: 9, color: "#4b5563" }}>{kpi.sub}</p>
          </div>
        ))}
      </motion.div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {SOC_METRICS.map((m, i) => {
          const Icon = m.icon;
          return (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.08 }}
              className="p-5 rounded-xl bg-white/3 border border-white/8"
            >
              <div className="flex items-center gap-2 mb-3">
                <Icon className={`w-4 h-4 ${m.color}`} />
                <p className="text-xs text-slate-500">{m.label}</p>
              </div>
              <p className="text-2xl font-bold text-white">{m.value}</p>
            </motion.div>
          );
        })}
      </div>

      {/* AI-Driven Recommendations */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="p-5 rounded-xl bg-white/3 border border-white/8 mb-4">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
          AI-Driven Recommendations
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {AI_REPORT_RECS.map((rec, i) => (
            <motion.div key={rec.label}
              initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35 + i * 0.1 }}
              style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "6px 0",
                borderBottom: i < AI_REPORT_RECS.length - 1 ? "0.5px solid rgba(255,255,255,0.06)" : "none" }}>
              <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4,
                color: rec.color, background: `${rec.color}20`, flexShrink: 0, marginTop: 1 }}>
                {rec.priority}
              </span>
              <div>
                <p style={{ fontSize: 12, color: "#e5e7eb", fontWeight: 500 }}>{rec.label}</p>
                <p style={{ fontSize: 10, color: "#6b7280" }}>{rec.detail}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Compliance Frameworks */}
      <div className="p-5 rounded-xl bg-white/3 border border-white/8 mb-6">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-4">
          Compliance Framework Coverage
        </p>
        <div className="space-y-3">
          {COMPLIANCE_FRAMEWORKS.map((c, i) => (
            <div key={c.label}>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">{c.label}</span>
                <span style={{ color: c.color, fontWeight: 600 }}>{c.pct}%</span>
              </div>
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  style={{ background: c.color }}
                  className="h-full rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${c.pct}%` }}
                  transition={{ duration: 0.7, delay: 0.4 + i * 0.12 }}
                />
              </div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 11, color: "#4b5563", marginTop: 10 }}>
          Report agent — evidence mapped · audit-ready export available
        </p>
      </div>

      {/* Shadow SOC — industry-specific */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="p-5 rounded-xl bg-blue-500/5 border border-blue-500/15 mb-8"
      >
        <p className="text-xs font-semibold text-blue-400 uppercase tracking-wide mb-1">Based on your industry profile</p>
        <p className="text-xs text-slate-500 mb-3">What similar {industry} organizations faced last month:</p>
        <ul className="space-y-1.5 mb-4">
          {shadow.threats.map((t) => (
            <li key={t} className="flex items-start gap-2 text-sm text-slate-300">
              <span className="text-red-400 mt-0.5 shrink-0">•</span>
              {t}
            </li>
          ))}
        </ul>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/15 border border-blue-500/25 text-[10px] font-bold text-blue-400 tracking-wide uppercase">
          <Zap className="w-2.5 h-2.5" />
          COGNNA focus: {shadow.focus}
        </span>
      </motion.div>

      {/* CTAs with clear hierarchy */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onComplete}
          className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20"
        >
          Connect Your Real Environment
          <ArrowRight className="w-4 h-4" />
        </button>
        <button className="px-6 py-3 border border-white/15 text-slate-300 hover:text-white hover:border-white/30 text-sm font-medium rounded-xl transition-all">
          Book Security Assessment
        </button>
        <button className="px-6 py-3 text-slate-500 hover:text-slate-400 text-sm transition-all">
          Download Report
        </button>
      </div>
    </motion.div>
  );
}

// ── Stage 5.5: Debrief ───────────────────────────────────────────────────────

const DEBRIEF_AGENTS = [
  { label: "Discover",    color: "#3d8ef0" },
  { label: "Detect",      color: "#f5c842" },
  { label: "Investigate", color: "#f04a4a" },
  { label: "Respond",     color: "#22d98a" },
];

const DEBRIEF_CARDS = [
  {
    label: "DISCOVER AGENT", color: "#3d8ef0",
    hero: "328", heroSub: "assets discovered",
    outputs: [
      { label: "Sources connected",  value: "8"     },
      { label: "Shadow SaaS apps",   value: "12"    },
      { label: "Risk exposure",      value: "$2.3M" },
    ],
  },
  {
    label: "DETECT AGENT", color: "#f5c842",
    hero: "7", heroSub: "threats confirmed",
    outputs: [
      { label: "Events processed",          value: "12,847" },
      { label: "False positives prevented", value: "847"    },
      { label: "Avg detection time",        value: "8.2s"   },
    ],
  },
  {
    label: "INVESTIGATE AGENT", color: "#f04a4a",
    hero: "87s", heroSub: "case built in",
    outputs: [
      { label: "Artifacts correlated", value: "9"             },
      { label: "MITRE techniques",     value: "5"             },
      { label: "Case ID",              value: "#IR-2024-0147" },
    ],
  },
  {
    label: "RESPOND AGENT", color: "#22d98a",
    hero: "4m 12s", heroSub: "mean time to respond",
    outputs: [
      { label: "Containment actions", value: "5"                            },
      { label: "CVE patched",         value: "CVE-2024-1234"                },
      { label: "Playbook",            value: "Ransomware Containment v2.1"  },
    ],
  },
];

function Stage5Debrief({ onNext, assetCount = 328, industry = "" }: { onNext: () => void; assetCount?: number; industry?: string }) {
  const dynamicCards = DEBRIEF_CARDS.map((card, i) =>
    i === 0 ? { ...card, hero: assetCount > 0 ? assetCount.toLocaleString() : card.hero } : card
  );
  const shadow = SHADOW_SOC[industry];
  void shadow;
  const [visiblePills, setVisiblePills] = useState(0);
  const [visibleCards, setVisibleCards] = useState(0);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    DEBRIEF_AGENTS.forEach((_, i) => {
      timers.push(setTimeout(() => setVisiblePills(i + 1), i * 150));
    });
    DEBRIEF_CARDS.forEach((_, i) => {
      timers.push(setTimeout(() => setVisibleCards(i + 1), 400 + i * 120));
    });
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <motion.div
      key="debrief"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      style={{ position: "absolute", inset: 0, background: "#0a0d14", overflowY: "auto" }}
    >
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "48px 24px" }}>

        {/* Section 1: Chapter header */}
        <div style={{ marginBottom: 32 }}>
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.18em",
            color: "#4b5563", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 12 }}>
            STEP 6 OF 7
          </p>
          <h1 style={{ fontSize: 28, fontWeight: 500, color: "#fff", marginBottom: 6, lineHeight: 1.2 }}>
            Your AI worked. Here&apos;s what happened.
          </h1>
          <p style={{ fontSize: 14, color: "#6b7280", marginBottom: 20 }}>
            4 agents · 1 incident · fully resolved
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {DEBRIEF_AGENTS.map((agent, i) => (
              <motion.div
                key={agent.label}
                initial={{ opacity: 0, y: 6 }}
                animate={i < visiblePills ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                transition={{ duration: 0.3 }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6,
                  padding: "5px 12px", borderRadius: 20, fontSize: 12,
                  border: `0.5px solid ${agent.color}40`,
                  background: `${agent.color}12`, color: agent.color, fontWeight: 500 }}
              >
                <span style={{ width: 7, height: 7, borderRadius: "50%",
                  background: "#22d98a", flexShrink: 0,
                  animation: "agentPulse 1.4s ease-in-out infinite" }} />
                {agent.label}
                <span style={{ fontSize: 10, color: "#6b7280", marginLeft: 2 }}>Complete</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Section 2: 2×2 agent recap cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 32 }}>
          {dynamicCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 20 }}
              animate={i < visibleCards ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.35 }}
              style={{ background: "#111420", border: "0.5px solid rgba(255,255,255,0.08)",
                borderRadius: 12, overflow: "hidden" }}
            >
              <div style={{ height: 3, background: card.color }} />
              <div style={{ padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%",
                    background: card.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 10, color: "#6b7280", fontWeight: 600,
                    letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    {card.label}
                  </span>
                </div>
                <p style={{ fontSize: 28, fontWeight: 700, color: "#fff", lineHeight: 1, marginBottom: 4 }}>
                  {card.hero}
                </p>
                <p style={{ fontSize: 11, color: "#6b7280", marginBottom: 12 }}>{card.heroSub}</p>
                <div style={{ height: 1, background: "rgba(255,255,255,0.06)", marginBottom: 12 }} />
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {card.outputs.map((out) => (
                    <div key={out.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ width: 5, height: 5, borderRadius: "50%",
                          background: card.color, flexShrink: 0 }} />
                        <span style={{ fontSize: 12, color: "#9ca3af" }}>{out.label}</span>
                      </div>
                      <span style={{ fontSize: 12, color: "#e5e7eb", fontWeight: 500 }}>{out.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Section 3: Incident resolved banner */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "16px 24px", borderRadius: 10, marginBottom: 32,
            background: "rgba(34,217,138,0.08)", border: "0.5px solid rgba(34,217,138,0.2)" }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
              <span style={{ fontSize: 20, color: "#22d98a", fontWeight: 700 }}>✓</span>
              <span style={{ fontSize: 14, color: "#22d98a", fontWeight: 700 }}>Incident Resolved</span>
            </div>
            <span style={{ fontSize: 12, color: "#6b7280" }}>Case #IR-2024-0147</span>
          </div>
          <div style={{ display: "flex", alignItems: "center" }}>
            {[
              "MTTR 4m 12s",
              "CVE-2024-1234 patched",
              "5 actions automated",
            ].map((text, i) => (
              <div key={text} style={{ display: "flex", alignItems: "center" }}>
                {i > 0 && (
                  <div style={{ width: 1, height: 20,
                    background: "rgba(255,255,255,0.1)", margin: "0 12px" }} />
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 5, height: 5, borderRadius: "50%",
                    background: "#22d98a", flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: "#9ca3af" }}>{text}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Section 4: CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0 }}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}
        >
          <button
            onClick={onNext}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#5ba3f5";
              e.currentTarget.style.transform = "scale(1.02)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#3d8ef0";
              e.currentTarget.style.transform = "scale(1)";
            }}
            style={{ background: "#3d8ef0", color: "#fff", fontSize: 14, fontWeight: 600,
              borderRadius: 8, padding: "14px 32px", border: "none", cursor: "pointer",
              transition: "all 0.2s" }}
          >
            View Your Security Operations Center →
          </button>
          <p style={{ fontSize: 11, color: "#4b5563" }}>
            Your personalized SOC is ready · Powered by COGNNA NEXUS
          </p>
        </motion.div>

      </div>
    </motion.div>
  );
}

// ── Transition overlay ────────────────────────────────────────────────────────

function TransitionOverlay({ agent, number, color, bg, tagline, capabilities }: {
  agent: string; number: string; color: string; bg: string;
  tagline: string; capabilities: string[];
}) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    const timers = capabilities.map((_, i) =>
      setTimeout(() => setVisibleCount(i + 1), 600 + i * 300)
    );
    return () => timers.forEach(clearTimeout);
  }, [capabilities]);

  return (
    <motion.div
      key="chapter-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      style={{
        position: "absolute", inset: 0,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        background: "#080c14", zIndex: 50,
      }}
    >
      {/* Wordmark */}
      <p style={{ position: "absolute", top: 28, fontSize: 10, fontWeight: 700,
        letterSpacing: "0.2em", color: "#1f2937", textTransform: "uppercase" }}>
        COGNNA NEXUS
      </p>

      {/* Agent number + name */}
      <motion.p
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        style={{ fontSize: 13, fontWeight: 700, color, fontFamily: "monospace",
          letterSpacing: "0.15em", marginBottom: 12 }}>
        {number} / {agent.toUpperCase()}
      </motion.p>

      {/* Tagline */}
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        style={{ fontSize: 22, fontWeight: 700, color: "#fff", textAlign: "center",
          maxWidth: 440, lineHeight: 1.35, marginBottom: 24 }}>
        {tagline}
      </motion.h1>

      {/* Divider */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.4, duration: 0.4 }}
        style={{ width: 48, height: 2, background: color, borderRadius: 1,
          marginBottom: 28, transformOrigin: "left" }}
      />

      {/* Capability bullets */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 48, minWidth: 340 }}>
        {capabilities.map((cap, i) => (
          <motion.div
            key={cap}
            initial={{ opacity: 0, x: -14 }}
            animate={i < visibleCount ? { opacity: 1, x: 0 } : { opacity: 0, x: -14 }}
            transition={{ duration: 0.35 }}
            style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{
              width: 6, height: 6, borderRadius: 2, flexShrink: 0,
              background: i < visibleCount ? color : "#1f2937",
              transform: "rotate(45deg)", transition: "background 0.3s",
            }} />
            <span style={{
              fontSize: 13, fontWeight: 500, transition: "color 0.3s",
              color: i < visibleCount ? "#d1d5db" : "#374151",
            }}>
              {cap}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{ width: 280, height: 2, background: "#1f2937", borderRadius: 1, overflow: "hidden" }}>
        <motion.div
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{ duration: 3.8, ease: "linear" }}
          style={{ height: "100%", background: color, borderRadius: 1 }}
        />
      </div>
    </motion.div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export default function AmplitudeFlow({ assignmentId, email, isPreview = false, progress = [] }: Props) {
  const savedProgress = readAmplitudeProgress(progress);
  const [stageIndex, setStageIndex]             = useState(() => normalizeStageIndex(savedProgress?.stageIndex));
  const [answers, setAnswers]                   = useState<AnswersState>(() => normalizeAnswers(savedProgress?.answers));
  const [selectedAssets, setSelectedAssets]     = useState<string[]>(() =>
    Array.isArray(savedProgress?.selectedAssets)
      ? savedProgress.selectedAssets.filter((asset): asset is string => typeof asset === "string")
      : []
  );
  const [deployingAsset, setDeployingAsset]     = useState<string | null>(null);
  const [incidentExpanded, setIncidentExpanded] = useState(false);
  const [saving, setSaving]                     = useState(false);
  const [transitioning, setTransitioning]       = useState(false);
  const [transitionKey, setTransitionKey]       = useState<number | null>(null);
  const [showDebrief, setShowDebrief]           = useState(() => !!savedProgress?.showDebrief);
  const lastSavedProgressRef = useRef("");
  const completedRef = useRef(false);

  // Shared Onboarding Case states
  const [caseId, setCaseId] = useState<string | null>(null);
  const [isDelegated, setIsDelegated] = useState(false);
  const [teammateEmail, setTeammateEmail] = useState<string | null>(null);
  const [technicalStatus, setTechnicalStatus] = useState<"pending" | "completed">("completed");

  const session = buildSessionConfig(answers, selectedAssets);

  // Fetch current case context on mount
  useEffect(() => {
    if (isPreview) return;
    fetch("/api/onboarding/case/current")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.case) {
          setCaseId(d.case.id);
          setIsDelegated(d.case.status === "delegated" || d.case.status === "technical_pending");
          if (d.teammateEmail) setTeammateEmail(d.teammateEmail);
          if (d.technicalStatus) setTechnicalStatus(d.technicalStatus);
        }
      })
      .catch(() => {});
  }, [isPreview]);

  // Sync answers and assets to user journey and onboarding case
  useEffect(() => {
    if (isPreview || stageIndex < -1) return;

    const progressValue = {
      stageIndex,
      answers,
      selectedAssets,
      showDebrief,
    };
    const serialized = JSON.stringify(progressValue);
    if (serialized === lastSavedProgressRef.current) return;
    lastSavedProgressRef.current = serialized;

    // 1. Save standard journey tracking progress
    fetch(`/api/user/journey/${assignmentId}/step`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        step_index: stageIndex + 1,
        field_id: AMPLITUDE_PROGRESS_FIELD,
        value: progressValue,
      }),
    }).catch(() => {});

    // 2. Save case-scoped response
    if (caseId) {
      fetch(`/api/onboarding/case/${caseId}/response`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "business",
          step_index: stageIndex + 1,
          field_id: AMPLITUDE_PROGRESS_FIELD,
          value: progressValue,
        }),
      }).catch(() => {});
    }
  }, [answers, assignmentId, email, isPreview, selectedAssets, showDebrief, stageIndex, caseId]);

  // Complete onboarding flow
  useEffect(() => {
    if (isPreview || stageIndex !== 5 || completedRef.current) return;
    completedRef.current = true;

    // 1. Complete journey
    fetch(`/api/user/journey/${assignmentId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => {
      completedRef.current = false;
    });

    // 2. Complete business section in case
    if (caseId) {
      fetch(`/api/onboarding/case/${caseId}/complete-section`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "business" }),
      }).catch(() => {});
    }
  }, [assignmentId, email, isPreview, stageIndex, caseId]);

  function advanceWithTransition(nextStage: number) {
    setTransitionKey(nextStage - 1);
    setTransitioning(true);
    setTimeout(() => {
      setTransitioning(false);
      setStageIndex(nextStage);
    }, 4000);
  }

  async function advanceFromStage1() {
    if (!isPreview) {
      setSaving(true);
      try {
        await fetch(`/api/user/journey/${assignmentId}/step`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, step_index: 0, field_id: "environment_config", value: answers }),
        });

        if (caseId) {
          await fetch(`/api/onboarding/case/${caseId}/response`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ section: "business", step_index: 0, field_id: "environment_config", value: answers }),
          });
        }
      } finally {
        setSaving(false);
      }
    }

    setTransitionKey(0);
    setTransitioning(true);
    setTimeout(() => {
      setTransitioning(false);
      setStageIndex(1);
    }, 4000);
  }

  const isDashboard = stageIndex === 5;

  return (
    <div className="h-screen bg-[#080c14] flex flex-col overflow-hidden">
      {!isDashboard && (
        <header className="shrink-0 border-b border-white/5 px-6 py-4 flex items-center gap-2 text-white">
          <Shield className="w-4 h-4 text-blue-400" />
          <span className="font-bold text-sm tracking-tight">COGNNA</span>
        </header>
      )}

      <div className="flex flex-1 overflow-hidden">
        {!isDashboard && (
          <aside className="w-56 shrink-0 border-r border-white/5 pt-8 px-6 overflow-y-auto">
            <p className="text-xs font-bold text-slate-500 tracking-widest mb-6">GETTING STARTED</p>
            {STAGES.map((label, i) => (
              <SidebarItem key={i} index={i} stageIndex={stageIndex} label={label} />
            ))}
          </aside>
        )}

        <main className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            {transitioning && transitionKey !== null ? (
              <TransitionOverlay key="overlay" {...TRANSITION_CONFIGS[transitionKey]} />
            ) : stageIndex === -2 ? (
              <SplashScreen key="splash" onDone={() => setStageIndex(-1)} />
            ) : stageIndex === -1 ? (
              <Stage0 key="s0" onStart={() => setStageIndex(0)} />
            ) : stageIndex === 0 ? (
              <Stage1
                key="s1"
                answers={answers}
                setAnswers={setAnswers}
                onNext={advanceFromStage1}
                onBack={() => setStageIndex(-1)}
                saving={saving}
                caseId={caseId}
                setCaseId={setCaseId}
                isDelegated={isDelegated}
                setIsDelegated={setIsDelegated}
                teammateEmail={teammateEmail}
                setTeammateEmail={setTeammateEmail}
                isPreview={isPreview}
                assignmentId={assignmentId}
              />
            ) : stageIndex === 1 ? (
              <Stage2 key="s2" selected={selectedAssets} setSelected={setSelectedAssets}
                deploying={deployingAsset} setDeploying={setDeployingAsset}
                onNext={() => advanceWithTransition(2)} />
            ) : stageIndex === 2 ? (
              <Stage3 key="s3" session={session} onNext={() => advanceWithTransition(3)} />
            ) : stageIndex === 3 ? (
              <Stage4 key="s4" expanded={incidentExpanded} setExpanded={setIncidentExpanded}
                onNext={() => advanceWithTransition(4)} session={session} />
            ) : stageIndex === 4 && !showDebrief ? (
              <Stage5Respond key="s4r" onNext={() => setShowDebrief(true)} primaryAsset={session.primaryAsset} />
            ) : stageIndex === 4 && showDebrief ? (
              <Stage5Debrief key="debrief" onNext={() => advanceWithTransition(5)} assetCount={session.assetCount} industry={session.industry} />
            ) : stageIndex === 5 ? (
              <Stage6Dashboard key="s6" title={answers.title} industry={answers.industry} userEmail={email} assetCount={session.assetCount} assets={selectedAssets} caseId={caseId ?? undefined} />
            ) : null}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
