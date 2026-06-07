"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Shield, User, Building2, Users, AlertTriangle, ChevronRight,
  CheckCircle, HelpCircle, Lock, Settings, Globe, Briefcase,
  Target, MessageSquare, Star, Award, Key, Database, Server, Network,
} from "lucide-react";
import type { UserJourneyConfig } from "@/lib/config";
import JourneyRenderer from "./JourneyRenderer";
import type { FlowStep } from "@/app/admin/flow-builder/components";

// Map icon name strings → Lucide components
const ICON_MAP: Record<string, React.ElementType> = {
  User, Users, Building2, AlertTriangle, Shield, Lock, Settings, Globe,
  Briefcase, Target, HelpCircle, MessageSquare, Star, Award, Key,
  Database, Server, Network,
};

interface DynamicOption {
  id: string;
  value: string;
  label: string;
  description: string;
  display_order: number;
}

interface DynamicQuestion {
  id: string;
  question: string;
  subtitle: string;
  icon_name: string;
  display_order: number;
  onboarding_options: DynamicOption[];
}

interface JourneyProgress {
  step_index: number;
  field_id: string;
  value: unknown;
  updated_at?: string;
}

const DEFAULT_LOADING_MESSAGES = [
  "Generating your environment...",
  "Importing threat intelligence...",
  "Mapping compliance controls...",
  "Correlating industry incidents...",
  "Finalizing your sandbox...",
];

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.35, ease: "easeOut" as const } },
  exit: (direction: number) => ({
    x: direction < 0 ? 60 : -60,
    opacity: 0,
    transition: { duration: 0.25, ease: "easeIn" as const },
  }),
};

export default function OnboardingPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<DynamicQuestion[]>([]);
  const [loadingMessages, setLoadingMessages] = useState<string[]>(DEFAULT_LOADING_MESSAGES);
  const [journeyConfig, setJourneyConfig] = useState<UserJourneyConfig>({
    showLoadingScreen: true,
    loadingDuration: 4800,
    skipOnboarding: false,
  });
  const [configLoading, setConfigLoading] = useState(true);

  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [activeAssignment, setActiveAssignment] = useState<{
    id: string;
    steps: FlowStep[];
    journey_name: string;
    template_type: string;
    progress?: JourneyProgress[];
  } | null>(null);

  const tenantQuery = () => {
    if (typeof window === "undefined") return "";
    const tenant =
      new URLSearchParams(window.location.search).get("tenant") ||
      localStorage.getItem("cognna_tenant") ||
      "";
    return tenant ? `?tenant=${encodeURIComponent(tenant)}` : "";
  };

  useEffect(() => {
    const email = typeof window !== "undefined" ? localStorage.getItem("cognna_email") || "" : "";
    const tenant = typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("tenant") || localStorage.getItem("cognna_tenant") || ""
      : "";

    const checkJourneyAssignment = email
      ? fetch(`/api/user/journey?email=${encodeURIComponent(email)}&tenant=${encodeURIComponent(tenant)}`)
          .then((r) => r.ok ? r.json() : { assignment: null })
          .catch(() => ({ assignment: null }))
      : Promise.resolve({ assignment: null });

    Promise.all([
      fetch(`/api/onboarding/questions${tenantQuery()}`).then((r) => r.json()),
      fetch(`/api/config${tenantQuery()}`).then((r) => r.json()),
      checkJourneyAssignment,
    ]).then(([qData, cfg, journeyData]) => {
      if (cfg.tenant?.slug && typeof window !== "undefined") {
        localStorage.setItem("cognna_tenant", cfg.tenant.slug);
      }

      // If there's an active journey assignment, render that instead
      if (journeyData.assignment) {
        const startStage = typeof window !== "undefined"
          ? parseInt(new URLSearchParams(window.location.search).get("startStage") || "0", 10)
          : 0;
        const assignment = journeyData.assignment;
        if (startStage > 0) {
          const existingProgressEntry = (assignment.progress || []).find(
            (p: JourneyProgress) => p.field_id === "amplitude_progress"
          );
          const existingStageIndex: number =
            existingProgressEntry && typeof (existingProgressEntry.value as Record<string, unknown>)?.stageIndex === "number"
              ? (existingProgressEntry.value as Record<string, unknown>).stageIndex as number
              : -2;
          // Only override if the invite's starting stage is ahead of saved progress
          if (startStage > existingStageIndex) {
            assignment.progress = [
              ...(assignment.progress || []).filter((p: JourneyProgress) => p.field_id !== "amplitude_progress"),
              { step_index: 1, field_id: "amplitude_progress", value: { stageIndex: startStage }, updated_at: new Date().toISOString() },
            ];
          }
        }
        setActiveAssignment(assignment);
        setConfigLoading(false);
        return;
      }

      if (journeyData.completed) {
        router.replace(`/dashboard${tenantQuery()}`);
        return;
      }

      setQuestions(qData.questions || []);
      if (cfg.loadingMessages?.length) setLoadingMessages(cfg.loadingMessages);
      if (cfg.userJourney) setJourneyConfig(cfg.userJourney);

      // Skip onboarding if configured
      if (cfg.userJourney?.skipOnboarding) {
        router.replace(`/dashboard${tenantQuery()}`);
        return;
      }

      // If no questions configured, skip to dashboard
      if ((qData.questions || []).length === 0) {
        router.replace(`/dashboard${tenantQuery()}`);
        return;
      }

      setConfigLoading(false);
    }).catch(() => setConfigLoading(false));
  }, [router]);

  const isLastStep = stepIndex === questions.length - 1;
  const currentStep = questions[stepIndex];

  useEffect(() => {
    if (!isLoading) return;

    const duration = journeyConfig.showLoadingScreen ? journeyConfig.loadingDuration : 0;

    if (!journeyConfig.showLoadingScreen) {
      // No loading screen — submit and redirect immediately
      const email = typeof window !== "undefined" ? localStorage.getItem("cognna_email") || "" : "";
      fetch(`/api/onboarding${tenantQuery()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, ...answers }),
      }).catch(() => {});
      if (typeof window !== "undefined") localStorage.setItem("cognna_profile", JSON.stringify(answers));
      router.push(`/dashboard${tenantQuery()}`);
      return;
    }

    const msgInterval = setInterval(() => {
      setLoadingMsgIdx((i) => (i + 1) % loadingMessages.length);
    }, 900);

    const progressInterval = setInterval(() => {
      setLoadingProgress((p) => (p >= 95 ? p : p + Math.random() * 12));
    }, 400);

    const timeout = setTimeout(async () => {
      clearInterval(msgInterval);
      clearInterval(progressInterval);
      setLoadingProgress(100);

      const email = typeof window !== "undefined" ? localStorage.getItem("cognna_email") || "" : "";
      try {
        await fetch(`/api/onboarding${tenantQuery()}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, ...answers }),
        });
      } catch {}

      if (typeof window !== "undefined") localStorage.setItem("cognna_profile", JSON.stringify(answers));
      setTimeout(() => router.push(`/dashboard${tenantQuery()}`), 400);
    }, duration);

    return () => {
      clearInterval(msgInterval);
      clearInterval(progressInterval);
      clearTimeout(timeout);
    };
  }, [isLoading, answers, router, loadingMessages, journeyConfig]);

  const selectOption = (questionId: string, value: string) => {
    const updated = { ...answers, [questionId]: value };
    setAnswers(updated);

    if (isLastStep) {
      setIsLoading(true);
      return;
    }

    setTimeout(() => {
      setDirection(1);
      setStepIndex((i) => i + 1);
    }, 180);
  };

  if (configLoading) {
    return (
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
      </div>
    );
  }

  if (activeAssignment) {
    const email = typeof window !== "undefined" ? localStorage.getItem("cognna_email") || "" : "";
    const tenant = typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("tenant") || localStorage.getItem("cognna_tenant") || ""
      : "";
    return (
      <div className="min-h-screen bg-[#080c14]">
        <JourneyRenderer
          assignmentId={activeAssignment.id}
          steps={activeAssignment.steps}
          email={email}
          tenantHint={tenant}
          templateType={activeAssignment.template_type}
          progress={activeAssignment.progress ?? []}
          onComplete={() => router.push(`/dashboard${tenantQuery()}`)}
        />
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
      </div>
    );
  }

  if (isLoading && journeyConfig.showLoadingScreen) {
    return (
      <LoadingScreen
        progress={loadingProgress}
        message={loadingMessages[loadingMsgIdx]}
        answers={answers}
        questions={questions}
      />
    );
  }

  const StepIcon = ICON_MAP[currentStep.icon_name] || HelpCircle;
  const currentAnswer = answers[currentStep.id];
  const opts = currentStep.onboarding_options;

  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full bg-[var(--primary)]/8 blur-[100px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[var(--primary-light)]" />
          <span className="font-bold text-lg tracking-tight text-white">COGNNA</span>
        </div>
        <span className="text-sm text-slate-500">
          Step {stepIndex + 1} of {questions.length}
        </span>
      </nav>

      {/* Progress bar */}
      <div className="relative z-10 h-0.5 bg-white/5">
        <motion.div
          className="h-full"
          style={{ background: `linear-gradient(to right, var(--primary), var(--secondary))` }}
          initial={{ width: 0 }}
          animate={{ width: `${((stepIndex + 1) / questions.length) * 100}%` }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-xl">
          {/* Step dots */}
          <div className="flex justify-center gap-2 mb-10">
            {questions.map((q, i) => (
              <div
                key={q.id}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  i === stepIndex
                    ? "w-6 bg-[var(--primary-light)]"
                    : i < stepIndex
                    ? "w-3 bg-[var(--primary-light)]/40"
                    : "w-3 bg-white/10"
                }`}
              />
            ))}
          </div>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={stepIndex}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              {/* Question header */}
              <div className="text-center mb-8">
                <div
                  className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-4 border"
                  style={{
                    backgroundColor: "var(--primary)22",
                    borderColor: "var(--primary)44",
                  }}
                >
                  <StepIcon className="w-5 h-5 text-[var(--primary-light)]" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">
                  {currentStep.question}
                </h2>
                <p className="text-slate-400 text-sm leading-relaxed">{currentStep.subtitle}</p>
              </div>

              {/* Options */}
              <div className={`grid gap-3 ${opts.length === 3 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                {opts.map((option) => {
                  const selected = currentAnswer === option.value;
                  return (
                    <button
                      key={option.id}
                      onClick={() => selectOption(currentStep.id, option.value)}
                      className={`relative text-left p-4 rounded-2xl border transition-all duration-200 group ${
                        selected
                          ? "border-[var(--primary)] bg-[var(--primary)]/15 shadow-[0_0_0_1px_var(--primary)33]"
                          : "border-white/8 bg-white/3 hover:border-white/20 hover:bg-white/6"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className={`font-semibold text-sm mb-0.5 ${selected ? "text-white" : "text-slate-200"}`}>
                            {option.label}
                          </div>
                          <div className="text-xs text-slate-500 leading-relaxed">
                            {option.description}
                          </div>
                        </div>
                        {selected ? (
                          <CheckCircle className="w-4.5 h-4.5 text-[var(--primary-light)] shrink-0 mt-0.5" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-600 shrink-0 mt-0.5 group-hover:text-slate-400 transition-colors" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {stepIndex > 0 && (
                <button
                  onClick={() => { setDirection(-1); setStepIndex((i) => i - 1); }}
                  className="mt-6 text-sm text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1 mx-auto"
                >
                  ← Back
                </button>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function LoadingScreen({
  progress,
  message,
  answers,
  questions,
}: {
  progress: number;
  message: string;
  answers: Record<string, string>;
  questions: DynamicQuestion[];
}) {
  // Map question IDs to labels for the summary display
  const summaryEntries = Object.entries(answers).map(([qId, value]) => {
    const q = questions.find((q) => q.id === qId);
    return { label: q?.question.split("?")[0].replace(/^(What|Which|How)\s*/i, "") || qId, value };
  });

  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col items-center justify-center px-6">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[600px] h-[500px] rounded-full bg-[var(--primary)]/10 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md text-center">
        <div className="relative inline-flex items-center justify-center w-20 h-20 mb-8">
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-[var(--primary)]/30"
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="absolute inset-2 rounded-full border-2 border-t-[var(--primary-light)] border-transparent"
            animate={{ rotate: -360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          />
          <Shield className="w-8 h-8 text-[var(--primary-light)]" />
        </div>

        <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">Building Your Sandbox</h2>

        <AnimatePresence mode="wait">
          <motion.p
            key={message}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="text-slate-400 text-sm mb-8"
          >
            {message}
          </motion.p>
        </AnimatePresence>

        <div className="h-1.5 bg-white/8 rounded-full overflow-hidden mb-6">
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(to right, var(--primary), var(--secondary))` }}
            animate={{ width: `${Math.min(progress, 100)}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 text-left">
          {summaryEntries.map(({ label, value }) => (
            <div key={label} className="bg-white/3 border border-white/7 rounded-xl px-3 py-2.5">
              <div className="text-xs text-slate-500 mb-0.5 truncate">{label}</div>
              <div className="text-sm text-slate-200 font-medium truncate">{value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
