"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, Check, ChevronRight, AlertTriangle, ArrowRight,
  Monitor, Server, Activity, Layers,
} from "lucide-react";
import InfraViz from "../InfraViz";

interface Props {
  assignmentId: string;
  email: string;
  isPreview?: boolean;
  onComplete: () => void;
}

const STAGES = [
  "Customize Environment",
  "Connect Assets",
  "Analyze Events & Logs",
  "Simulate Incident Response",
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
        <span
          className={`text-sm leading-tight pt-0.5 transition-colors ${
            active ? "font-semibold text-white" : "text-slate-500"
          }`}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

// ── Stage 0: Welcome ─────────────────────────────────────────────────────────

function Stage0({ onStart }: { onStart: () => void }) {
  return (
    <motion.div key="s0" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="flex h-full">

      {/* Left: welcome content */}
      <div className="flex-1 flex flex-col justify-center px-16 py-12 border-r border-white/5">

        {/* Live badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold tracking-wide mb-8 w-fit">
          <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
          AI-Powered Security Operations
        </div>

        <h1 className="text-4xl font-bold text-white leading-tight mb-4">
          Welcome to COGNNA
        </h1>
        <p className="text-slate-400 text-base leading-relaxed mb-10 max-w-lg">
          COGNNA activates AI-powered security operations to help your organization monitor assets, detect threats, and improve compliance readiness in real time.
        </p>

        {/* Value props */}
        <div className="space-y-5 mb-12">
          {[
            {
              icon: Shield,
              label: "Continuous Threat Detection",
              desc: "Detect and validate suspicious activity across endpoints, servers, identities, and cloud infrastructure.",
            },
            {
              icon: Layers,
              label: "Compliance Readiness Visibility",
              desc: "Measure operational resilience and readiness across frameworks like NCA and SAMA.",
            },
            {
              icon: Activity,
              label: "AI-Powered Incident Response",
              desc: "Reduce false positives and accelerate investigations with AI-correlated incident workflows.",
            },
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

      {/* Right: InfraViz teaser (full final state) */}
      <div className="w-2/5 shrink-0 bg-[#060a12] relative overflow-hidden">
        <div className="absolute top-4 right-4 text-xs text-slate-700 font-mono uppercase tracking-wider z-10">
          Infrastructure Preview
        </div>
        {/* Bottom fade so it feels like a teaser */}
        <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#060a12] to-transparent z-10" />
        <div className="w-full min-h-[460px] h-full">
          <InfraViz stepIndex={5} />
        </div>
      </div>
    </motion.div>
  );
}

// ── Stage 1: Customize Environment (one question at a time) ─────────────────

function Stage1({
  answers,
  setAnswers,
  onNext,
  onBack,
  saving,
}: {
  answers: { industry: string; orgSize: string; title: string; mainGoal: string[] };
  setAnswers: React.Dispatch<React.SetStateAction<{ industry: string; orgSize: string; title: string; mainGoal: string[] }>>;
  onNext: () => void;
  onBack: () => void;
  saving: boolean;
}) {
  const [qIdx, setQIdx]           = useState(0);
  const [direction, setDirection] = useState(1);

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
    if (qIdx === 0) {
      onBack();
    } else {
      setDirection(-1);
      setQIdx((i) => i - 1);
    }
  }

  function selectAndAdvance(field: "industry" | "orgSize", value: string) {
    setAnswers((a) => ({ ...a, [field]: value }));
    setTimeout(() => { setDirection(1); setQIdx((i) => i + 1); }, 320);
  }

  const cardCls = (sel: boolean) =>
    `px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer text-left ${
      sel
        ? "bg-blue-500/15 border-blue-500/40 text-blue-300"
        : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
    }`;

  const pillCls = (sel: boolean) =>
    `px-4 py-2 rounded-full border text-sm font-medium transition-all cursor-pointer ${
      sel
        ? "bg-blue-500/15 border-blue-500/40 text-blue-300"
        : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
    }`;

  const BackBtn = () => (
    <button
      onClick={goBack}
      className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-sm font-medium transition-all"
    >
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
          <div className="mt-5">
            <BackBtn />
          </div>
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
          <div className="mt-5">
            <BackBtn />
          </div>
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
                  <button onClick={advance} className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all">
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
            <BackBtn />
            <AnimatePresence>
              {answers.mainGoal.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <button onClick={onNext} disabled={saving} className="flex items-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all disabled:opacity-50">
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
      <div className="flex-1 flex flex-col px-10 py-10 border-r border-white/5">

        {/* Title + progress */}
        <div className="shrink-0">
          <p className="text-xs font-semibold text-blue-400 tracking-widest uppercase mb-2">WELCOME TO COGNNA</p>
          <h1 className="text-2xl font-bold text-white mb-1">Let's personalize your Security Operations Center</h1>
          <p className="text-slate-400 text-sm">We'll generate a realistic security environment tailored to your organization.</p>
          <div className="flex items-center gap-1.5 mt-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`rounded-full transition-all duration-300 ${
                i === qIdx ? "w-6 h-1.5 bg-blue-500" : i < qIdx ? "w-1.5 h-1.5 bg-blue-500/50" : "w-1.5 h-1.5 bg-white/10"
              }`} />
            ))}
          </div>
        </div>

        {/* Animated question — button lives inside each question node */}
        <div className="mt-8 w-full max-w-lg">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div key={qIdx} custom={direction} variants={qVariants} initial="enter" animate="center" exit="exit">
              <p className="text-base font-semibold text-slate-200 mb-5">{currentQ.label}</p>
              {currentQ.node}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Right: InfraViz — can scroll if container is shorter than diagram */}
      <div className="w-2/5 shrink-0 bg-[#060a12] relative overflow-y-auto">
        <div className="absolute top-4 right-4 text-xs text-slate-700 font-mono uppercase tracking-wider z-10">
          Infrastructure Preview
        </div>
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
      { id: "firewall", label: "Firewall / WAF",    detail: "Firewall logs streaming" },
      { id: "ids",      label: "IDS / IPS",         detail: "Intrusion rules loaded" },
      { id: "dns",      label: "DNS",               detail: "DNS traffic captured" },
      { id: "ad",       label: "Active Directory",  detail: "7,241 objects synced" },
    ],
  },
];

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
  const coverage = Math.min(Math.round((selected.length / 8) * 100), 100);
  const allItems = ASSET_GROUPS.flatMap((g) => g.items);
  const deployingDetail = allItems.find((a) => a.id === deploying)?.detail ?? "";

  function toggle(id: string) {
    if (selected.includes(id)) {
      setSelected((p) => p.filter((x) => x !== id));
      return;
    }
    setSelected((p) => [...p, id]);
    setDeploying(id);
    setTimeout(() => setDeploying(null), 1500);
  }

  return (
    <motion.div key="s2" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="px-10 py-10 max-w-2xl h-full overflow-y-auto">
      <p className="text-xs font-semibold text-blue-400 tracking-widest uppercase mb-2">STEP 2 OF 5</p>
      <h1 className="text-2xl font-bold text-white mb-1">Connect Your Security Assets</h1>
      <p className="text-slate-400 text-sm mb-8">COGNNA maps and monitors your critical infrastructure to assess operational resilience and compliance readiness.</p>

      {/* Deploy toast */}
      <AnimatePresence>
        {deploying && (
          <motion.div key="toast" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="mb-4 px-4 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-xs font-mono text-green-400">
            <span className="animate-pulse">Deploying monitoring agent...</span>
            {" "}✓ {deployingDetail}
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
                return (
                  <button
                    key={asset.id}
                    onClick={() => toggle(asset.id)}
                    className={`px-4 py-3 rounded-xl border text-left text-sm transition-all ${
                      sel
                        ? "bg-blue-500/15 border-blue-500/30 text-blue-300"
                        : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {sel && <Check className="w-3.5 h-3.5 shrink-0 text-blue-400" />}
                      <span className="font-medium">{asset.label}</span>
                    </div>
                    {sel && <p className="text-xs text-green-400 mt-1 font-mono">✓ {asset.detail}</p>}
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
              <span className="text-sm font-bold text-blue-400">{selected.length >= 4 ? "61%" : `${coverage}%`}</span>
            </div>
            <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: selected.length >= 4 ? "61%" : `${coverage}%` }}
              />
            </div>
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
    </motion.div>
  );
}

// ── Stage 3: Analyze Events & Logs ──────────────────────────────────────────

const LOG_LINES = [
  "✓ Windows authentication logs received",
  "✓ Firewall traffic analyzed",
  "✓ DNS anomalies detected",
  "✓ Threat intelligence matched",
  "✓ Correlating suspicious behavior",
  "✓ Baseline established",
];

const METRICS = [
  { label: "Events Collected",  value: "12,847" },
  { label: "Logs Correlated",   value: "3,291"  },
  { label: "Threats Identified",value: "7"      },
  { label: "Assets Reporting",  value: "328"    },
];

function Stage3({ onNext }: { onNext: () => void }) {
  const [lines, setLines] = useState<string[]>([]);
  const [showMetrics, setShowMetrics] = useState(false);

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      if (i < LOG_LINES.length) {
        setLines((prev) => [...prev, LOG_LINES[i]]);
        if (i === 3) setShowMetrics(true);
        i++;
      } else {
        clearInterval(id);
      }
    }, 600);
    return () => clearInterval(id);
  }, []);

  const ctaReady = lines.length >= 4;

  return (
    <motion.div key="s3" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="px-10 py-10 max-w-2xl h-full overflow-y-auto">
      <p className="text-xs font-semibold text-blue-400 tracking-widest uppercase mb-2">STEP 3 OF 5</p>
      <h1 className="text-2xl font-bold text-white mb-1">Analyzing Security Events & Logs</h1>
      <p className="text-slate-400 text-sm mb-8">COGNNA is collecting and correlating security telemetry across your environment.</p>

      {/* Terminal */}
      <div className="bg-black/50 border border-white/8 rounded-xl p-5 font-mono text-xs min-h-[160px] space-y-1.5">
        {lines.map((line, i) => (
          <motion.p key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="text-green-400">
            {line}
          </motion.p>
        ))}
        {lines.length < LOG_LINES.length && (
          <span className="text-green-500/50 animate-pulse">▮</span>
        )}
      </div>

      {/* Metrics */}
      <AnimatePresence>
        {showMetrics && (
          <motion.div key="metrics" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-3 mt-6">
            {METRICS.map((m, i) => (
              <motion.div
                key={m.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="p-4 rounded-xl bg-white/3 border border-white/8"
              >
                <p className="text-xs text-slate-500 mb-1">{m.label}</p>
                <p className="text-xl font-bold text-white">{m.value}</p>
              </motion.div>
            ))}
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
    </motion.div>
  );
}

// ── Stage 4: Incident Response ───────────────────────────────────────────────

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
}: {
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  onNext: () => void;
}) {
  return (
    <motion.div key="s4" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="px-10 py-10 max-w-2xl h-full overflow-y-auto">
      <p className="text-xs font-semibold text-red-400 tracking-widest uppercase mb-2">STEP 4 OF 5</p>
      <h1 className="text-2xl font-bold text-white mb-1">COGNNA Detected Potential Threat Activity</h1>
      <p className="text-slate-400 text-sm mb-8">AI-powered incident correlation identified anomalous behavior across your environment.</p>

      {/* Timeline */}
      <div className="flex flex-wrap items-center gap-1.5 mb-8">
        {TIMELINE.map((step, i) => (
          <div key={step} className="flex items-center gap-1.5">
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.15, duration: 0.3 }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                i < 5
                  ? "bg-green-500/10 border-green-500/20 text-green-400"
                  : "bg-amber-500/10 border-amber-500/20 text-amber-400"
              }`}
            >
              {step}
            </motion.div>
            {i < TIMELINE.length - 1 && <ChevronRight className="w-3 h-3 text-slate-700 shrink-0" />}
          </div>
        ))}
      </div>

      {/* Outcome cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}
          className="p-5 rounded-xl border border-amber-500/20 bg-amber-500/5">
          <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-2">False Positives</p>
          <p className="text-2xl font-bold text-white mb-1">3</p>
          <p className="text-xs text-amber-300/70">alerts safely closed</p>
          <p className="text-xs text-slate-500 mt-2">Internal administrative activity detected</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.65 }}
          className="p-5 rounded-xl border border-red-500/20 bg-red-500/5">
          <p className="text-xs font-semibold text-red-400 uppercase tracking-wide mb-2">Real Incidents</p>
          <p className="text-2xl font-bold text-white mb-1">7</p>
          <p className="text-xs text-red-300/70">threats escalated</p>
          <p className="text-xs text-slate-500 mt-2">Digital forensic investigation initiated</p>
        </motion.div>
      </div>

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
              <div className="mt-3 p-4 rounded-xl bg-red-500/5 border border-red-500/15 space-y-2 text-xs font-mono">
                <p className="text-red-300">Compromised Asset: <span className="text-white">DESKTOP-SRV03</span></p>
                <p className="text-amber-300">Lateral Movement: <span className="text-white">Detected — 3 hops</span></p>
                <p className="text-blue-300">IOC Scan: <span className="text-white">Complete — 2 matches</span></p>
                <p className="text-green-300">Recommendation: <span className="text-white">Patch CVE-2024-1234, isolate DESKTOP-SRV03</span></p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={onNext}
        className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all flex items-center gap-2"
      >
        View My Security Operations Center
        <ArrowRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

// ── Stage 5: SOC Dashboard ───────────────────────────────────────────────────

const SOC_METRICS = [
  { label: "Assets Monitored",   value: "2,180", icon: Server,   color: "text-blue-400"   },
  { label: "Security Posture",   value: "61%",   icon: Activity, color: "text-amber-400"  },
  { label: "Incidents Resolved", value: "29",    icon: Monitor,  color: "text-green-400"  },
  { label: "NCA/SAMA Readiness", value: "61%",   icon: Layers,   color: "text-purple-400" },
];

const COMPLIANCE = [
  { label: "Asset Management",   pct: 30 },
  { label: "Events & Logs",      pct: 30 },
  { label: "Threat Management",  pct: 40 },
];

function Stage5({ onComplete }: { onComplete: () => void }) {
  return (
    <motion.div key="s5" variants={stageVariants} initial="initial" animate="animate" exit="exit" className="px-10 py-10 max-w-2xl h-full overflow-y-auto">
      <p className="text-xs font-semibold text-green-400 tracking-widest uppercase mb-2">YOUR SOC IS ACTIVE</p>
      <h1 className="text-2xl font-bold text-white mb-1">Your Security Operations Center is Active</h1>
      <p className="text-slate-400 text-sm mb-8">COGNNA has generated a realistic security environment tailored to your organization.</p>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 mb-8">
        {SOC_METRICS.map((m, i) => {
          const Icon = m.icon;
          return (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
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

      {/* Compliance */}
      <div className="p-5 rounded-xl bg-white/3 border border-white/8 mb-6">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-4">Compliance Breakdown</p>
        <div className="space-y-3">
          {COMPLIANCE.map((c, i) => (
            <div key={c.label}>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">{c.label}</span>
                <span className="text-slate-500">{c.pct}%</span>
              </div>
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-blue-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${c.pct}%` }}
                  transition={{ duration: 0.7, delay: 0.3 + i * 0.15 }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Executive insight */}
      <div className="p-4 rounded-xl bg-blue-500/8 border border-blue-500/15 mb-8">
        <p className="text-sm text-blue-300">
          COGNNA reduced operational threat exposure by{" "}
          <span className="text-white font-bold">73%</span> through AI-correlated incident validation and threat response workflows.
        </p>
      </div>

      {/* 3 CTAs */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onComplete}
          className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all flex items-center justify-center gap-2"
        >
          Connect Your Real Environment
          <ArrowRight className="w-4 h-4" />
        </button>
        <button className="px-6 py-3 border border-white/10 text-slate-300 hover:text-white hover:border-white/20 text-sm font-medium rounded-xl transition-all">
          Book Security Assessment
        </button>
        <button className="px-6 py-3 text-slate-500 hover:text-slate-400 text-sm transition-all">
          Download Report
        </button>
      </div>
    </motion.div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export default function AmplitudeFlow({ assignmentId, email, isPreview = false, onComplete }: Props) {
  const [stageIndex, setStageIndex]     = useState(-1);
  const [answers, setAnswers]           = useState({ industry: "", orgSize: "", title: "", mainGoal: [] as string[] });
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [deployingAsset, setDeployingAsset] = useState<string | null>(null);
  const [incidentExpanded, setIncidentExpanded] = useState(false);
  const [saving, setSaving]             = useState(false);

  async function advanceFromStage1() {
    if (!isPreview) {
      setSaving(true);
      try {
        await fetch(`/api/user/journey/${assignmentId}/step`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, step_index: 0, field_id: "environment_config", value: answers }),
        });
      } finally {
        setSaving(false);
      }
    }
    setStageIndex(1);
  }

  const advance = () => setStageIndex((i) => i + 1);

  return (
    <div className="h-screen bg-[#080c14] flex flex-col overflow-hidden">
      {/* Top nav */}
      <header className="shrink-0 border-b border-white/5 px-6 py-4 flex items-center gap-2">
        <Shield className="w-4 h-4 text-blue-400" />
        <span className="font-bold text-sm tracking-tight text-white">COGNNA</span>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-56 shrink-0 border-r border-white/5 pt-8 px-6 overflow-y-auto">
          <p className="text-xs font-bold text-slate-500 tracking-widest mb-6">GETTING STARTED</p>
          {STAGES.map((label, i) => (
            <SidebarItem key={i} index={i} stageIndex={stageIndex} label={label} />
          ))}
        </aside>

        {/* Main */}
        <main className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {stageIndex === -1 && (
              <Stage0 key="s0" onStart={() => setStageIndex(0)} />
            )}
            {stageIndex === 0 && (
              <Stage1 key="s1" answers={answers} setAnswers={setAnswers} onNext={advanceFromStage1} onBack={() => setStageIndex(-1)} saving={saving} />
            )}
            {stageIndex === 1 && (
              <Stage2 key="s2" selected={selectedAssets} setSelected={setSelectedAssets}
                deploying={deployingAsset} setDeploying={setDeployingAsset} onNext={advance} />
            )}
            {stageIndex === 2 && <Stage3 key="s3" onNext={advance} />}
            {stageIndex === 3 && (
              <Stage4 key="s4" expanded={incidentExpanded} setExpanded={setIncidentExpanded} onNext={advance} />
            )}
            {stageIndex === 4 && <Stage5 key="s5" onComplete={onComplete} />}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
