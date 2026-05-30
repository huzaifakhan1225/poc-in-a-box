"use client";

import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, Check, AlertCircle, Shield } from "lucide-react";
import type { FlowStep, StepSettings } from "@/app/admin/flow-builder/components";
import AmplitudeFlow from "./amplitude/AmplitudeFlow";

interface Props {
  assignmentId: string;
  steps: FlowStep[];
  email: string;
  tenantHint: string;
  isPreview?: boolean;
  templateType?: string;
  progress?: JourneyProgress[];
  onComplete: () => void;
}

interface JourneyProgress {
  step_index: number;
  field_id: string;
  value: unknown;
  updated_at?: string;
}

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.35, ease: "easeOut" as const } },
  exit: (direction: number) => ({
    x: direction < 0 ? 60 : -60,
    opacity: 0,
    transition: { duration: 0.25, ease: "easeIn" as const },
  }),
};

function getOptionLabel(opt: string | { value: string; label: string }): string {
  return typeof opt === "string" ? opt : opt.label;
}
function getOptionValue(opt: string | { value: string; label: string }): string {
  return typeof opt === "string" ? opt : opt.value;
}

function StepRenderer({
  step,
  response,
  onChange,
  error,
}: {
  step: FlowStep;
  response: unknown;
  onChange: (val: unknown) => void;
  error: string | null;
}) {
  const s: StepSettings = step.settings ?? {};
  const strVal = typeof response === "string" ? response : "";
  const arrVal = Array.isArray(response) ? (response as string[]) : [];

  const inputClass =
    "w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/50 text-sm";

  switch (step.type) {
    case "welcome_screen":
      return (
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/15 border border-blue-500/20 flex items-center justify-center mx-auto">
            <Check className="w-8 h-8 text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">{s.title || step.label}</h1>
          {s.subtitle && <p className="text-slate-400 text-sm">{s.subtitle}</p>}
        </div>
      );

    case "success_screen":
      return (
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-green-500/15 border border-green-500/20 flex items-center justify-center mx-auto">
            <Check className="w-8 h-8 text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">{s.title || step.label}</h1>
          {s.subtitle && <p className="text-slate-400 text-sm">{s.subtitle}</p>}
        </div>
      );

    case "text_input":
    case "email_input":
    case "phone_input":
    case "password_input":
      return (
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-300">
            {s.label || step.label}
            {s.required && <span className="text-red-400 ml-1">*</span>}
          </label>
          <input
            type={step.type === "email_input" ? "email" : step.type === "phone_input" ? "tel" : step.type === "password_input" ? "password" : "text"}
            placeholder={s.placeholder ?? ""}
            value={strVal}
            onChange={(e) => onChange(e.target.value)}
            className={inputClass}
          />
          {s.helperText && <p className="text-xs text-slate-500">{s.helperText}</p>}
        </div>
      );

    case "number_input":
      return (
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-300">
            {s.label || step.label}
            {s.required && <span className="text-red-400 ml-1">*</span>}
          </label>
          <input
            type="number"
            placeholder={s.placeholder ?? ""}
            value={strVal}
            min={s.min}
            max={s.max}
            onChange={(e) => onChange(e.target.value)}
            className={inputClass}
          />
        </div>
      );

    case "textarea":
      return (
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-300">
            {s.label || step.label}
            {s.required && <span className="text-red-400 ml-1">*</span>}
          </label>
          <textarea
            placeholder={s.placeholder ?? ""}
            value={strVal}
            rows={4}
            onChange={(e) => onChange(e.target.value)}
            className={inputClass + " resize-none"}
          />
        </div>
      );

    case "dropdown": {
      const opts = s.options ?? [];
      return (
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-300">
            {s.label || step.label}
            {s.required && <span className="text-red-400 ml-1">*</span>}
          </label>
          <select
            value={strVal}
            onChange={(e) => onChange(e.target.value)}
            className={inputClass + " cursor-pointer"}
          >
            <option value="" disabled className="bg-[#0a0f1a]">
              {s.placeholder || "Select an option"}
            </option>
            {opts.map((opt) => (
              <option key={getOptionValue(opt)} value={getOptionValue(opt)} className="bg-[#0a0f1a]">
                {getOptionLabel(opt)}
              </option>
            ))}
          </select>
        </div>
      );
    }

    case "radio_buttons": {
      const opts = s.options ?? [];
      return (
        <div className="space-y-3">
          <label className="text-sm font-medium text-slate-300">
            {s.label || step.label}
            {s.required && <span className="text-red-400 ml-1">*</span>}
          </label>
          <div className="space-y-2">
            {opts.map((opt) => {
              const val = getOptionValue(opt);
              const lbl = getOptionLabel(opt);
              const selected = strVal === val;
              return (
                <button
                  key={val}
                  onClick={() => onChange(val)}
                  className={`w-full px-4 py-3 rounded-xl border text-left text-sm font-medium transition-all ${
                    selected
                      ? "bg-blue-500/15 border-blue-500/40 text-blue-300"
                      : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    case "role_selection": {
      const opts = s.options ?? [];
      return (
        <div className="space-y-3">
          <label className="text-sm font-medium text-slate-300">
            {s.label || step.label}
            {s.required && <span className="text-red-400 ml-1">*</span>}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {opts.map((opt) => {
              const val = getOptionValue(opt);
              const lbl = getOptionLabel(opt);
              const selected = strVal === val;
              return (
                <button
                  key={val}
                  onClick={() => onChange(val)}
                  className={`px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                    selected
                      ? "bg-blue-500/15 border-blue-500/40 text-blue-300"
                      : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    case "checkboxes":
    case "multi_select":
    case "preferences_selection": {
      const opts = s.options ?? [];
      return (
        <div className="space-y-3">
          <label className="text-sm font-medium text-slate-300">
            {s.label || step.label}
            {s.required && <span className="text-red-400 ml-1">*</span>}
          </label>
          <div className="flex flex-wrap gap-2">
            {opts.map((opt) => {
              const val = getOptionValue(opt);
              const lbl = getOptionLabel(opt);
              const selected = arrVal.includes(val);
              return (
                <button
                  key={val}
                  onClick={() => {
                    onChange(
                      selected ? arrVal.filter((v) => v !== val) : [...arrVal, val]
                    );
                  }}
                  className={`px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                    selected
                      ? "bg-blue-500/15 border-blue-500/40 text-blue-300"
                      : "bg-white/3 border-white/8 text-slate-300 hover:border-white/20 hover:bg-white/5"
                  }`}
                >
                  {selected && <Check className="w-3 h-3 inline mr-1.5" />}
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    case "toggle_switch": {
      const isOn = strVal === "true";
      return (
        <div className="flex items-center justify-between px-4 py-4 rounded-xl bg-white/3 border border-white/8">
          <div>
            <p className="text-sm font-medium text-slate-300">{s.label || step.label}</p>
            {s.helperText && <p className="text-xs text-slate-500 mt-0.5">{s.helperText}</p>}
          </div>
          <button
            onClick={() => onChange(isOn ? "false" : "true")}
            className={`w-11 h-6 rounded-full transition-colors relative ${isOn ? "bg-blue-500" : "bg-white/10"}`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${isOn ? "left-5" : "left-0.5"}`}
            />
          </button>
        </div>
      );
    }

    case "terms_checkbox":
    case "consent_section": {
      const isChecked = strVal === "true";
      return (
        <div className="space-y-2">
          <button
            onClick={() => onChange(isChecked ? "false" : "true")}
            className="flex items-start gap-3 w-full text-left"
          >
            <div
              className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all ${
                isChecked ? "bg-blue-500 border-blue-500" : "border-white/20 bg-white/5"
              }`}
            >
              {isChecked && <Check className="w-2.5 h-2.5 text-white" />}
            </div>
            <span className="text-sm text-slate-300">{s.content || s.label || step.label}</span>
          </button>
        </div>
      );
    }

    case "heading":
      return (
        <h2 className="text-xl font-bold text-white">{s.title || s.content || step.label}</h2>
      );

    case "paragraph":
    case "info_card":
      return (
        <div className={`p-4 rounded-xl ${step.type === "info_card" ? "bg-blue-500/8 border border-blue-500/15" : ""}`}>
          <p className="text-sm text-slate-400">{s.content || step.label}</p>
        </div>
      );

    case "alert_box": {
      const variantClass =
        s.variant === "warning"
          ? "bg-amber-500/8 border-amber-500/20 text-amber-300"
          : s.variant === "success"
          ? "bg-green-500/8 border-green-500/20 text-green-300"
          : s.variant === "error"
          ? "bg-red-500/8 border-red-500/20 text-red-300"
          : "bg-blue-500/8 border-blue-500/20 text-blue-300";
      return (
        <div className={`flex gap-3 p-4 rounded-xl border ${variantClass}`}>
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <p className="text-sm">{s.content || step.label}</p>
        </div>
      );
    }

    case "divider":
      return <hr className="border-white/8" />;

    case "review_confirm":
      return (
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-300">{s.label || "Review your answers"}</p>
          <p className="text-xs text-slate-500">Summary of responses will appear here.</p>
        </div>
      );

    default:
      return (
        <div className="p-4 rounded-xl bg-white/3 border border-white/8">
          <p className="text-xs text-slate-500 font-mono">[{step.type}]</p>
          <p className="text-sm text-slate-400 mt-1">{s.label || step.label}</p>
        </div>
      );
  }
}

const INFORMATIONAL_TYPES = new Set([
  "heading", "paragraph", "info_card", "alert_box", "divider",
]);

function isAutoAdvance(step: FlowStep): boolean {
  return INFORMATIONAL_TYPES.has(step.type);
}

function validateStep(step: FlowStep, response: unknown): string | null {
  if (isAutoAdvance(step) || step.type === "welcome_screen" || step.type === "success_screen") {
    return null;
  }
  const s = step.settings ?? {};
  if (!s.required) return null;

  if (Array.isArray(response)) {
    return response.length === 0 ? "Please make a selection" : null;
  }
  const str = typeof response === "string" ? response : "";
  if (!str.trim()) return "This field is required";

  if (step.type === "terms_checkbox" || step.type === "consent_section") {
    return str !== "true" ? "You must accept to continue" : null;
  }
  return null;
}

export default function JourneyRenderer({
  assignmentId,
  steps,
  email,
  tenantHint,
  isPreview = false,
  templateType,
  progress: savedProgressRows = [],
  onComplete,
}: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [responses, setResponses] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewDone, setPreviewDone] = useState(false);

  const step = steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const progress = steps.length > 1 ? Math.round((stepIndex / (steps.length - 1)) * 100) : 0;

  const getResponse = useCallback(
    (fieldId: string) => responses[fieldId] ?? "",
    [responses]
  );

  const currentFieldId = step?.id ?? String(stepIndex);
  const currentResponse = getResponse(currentFieldId);

  const saveStepResponse = async (idx: number, fieldId: string, value: unknown) => {
    if (isPreview) return;
    await fetch(`/api/user/journey/${assignmentId}/step`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, step_index: idx, field_id: fieldId, value }),
    });
  };

  const handleNext = async () => {
    if (!step) return;

    // Validate
    const validationError = validateStep(step, currentResponse);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);

    if (step.type === "success_screen") {
      // Complete the journey
      if (!isPreview) {
        setSaving(true);
        try {
          await fetch(`/api/user/journey/${assignmentId}/complete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
        } finally {
          setSaving(false);
        }
      } else {
        setPreviewDone(true);
        setTimeout(() => {
          setPreviewDone(false);
          setStepIndex(0);
          setDirection(-1);
          setResponses({});
        }, 1500);
        return;
      }
      onComplete();
      return;
    }

    // Save response for non-informational steps
    if (!isAutoAdvance(step)) {
      setSaving(true);
      await saveStepResponse(stepIndex, currentFieldId, currentResponse);
      setSaving(false);
    }

    setDirection(1);
    setStepIndex((i) => i + 1);
  };

  const handleBack = () => {
    setError(null);
    setDirection(-1);
    setStepIndex((i) => i - 1);
  };

  if (!step) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-slate-500">No steps to display.</p>
      </div>
    );
  }

  const isWelcomeOrSuccess = step.type === "welcome_screen" || step.type === "success_screen";
  const buttonText =
    step.type === "success_screen"
      ? (step.settings?.buttonText || "Complete")
      : step.type === "welcome_screen"
      ? (step.settings?.buttonText || "Get Started")
      : "Continue";

  // Shared step content block (used by both layouts)
  const stepContent = (
    <AnimatePresence custom={direction} mode="wait">
      <motion.div
        key={stepIndex}
        custom={direction}
        variants={slideVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="space-y-6"
      >
        <StepRenderer
          step={step}
          response={currentResponse}
          onChange={(val) => {
            setError(null);
            setResponses((prev) => ({ ...prev, [currentFieldId]: val }));
          }}
          error={error}
        />

        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex items-center gap-3 pt-2">
          {!isFirst && !isWelcomeOrSuccess && (
            <button
              onClick={handleBack}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm text-slate-400 hover:text-slate-300 border border-white/8 hover:border-white/15 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          )}
          <button
            onClick={handleNext}
            disabled={saving}
            className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-all disabled:opacity-50"
          >
            {saving ? "Saving..." : buttonText}
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );

  // Shared step dots
  const stepDots = steps.length > 1 && (
    <div className="flex items-center gap-1.5">
      {steps.map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all ${
            i === stepIndex
              ? "w-6 h-1.5 bg-blue-500"
              : i < stepIndex
              ? "w-1.5 h-1.5 bg-blue-500/40"
              : "w-1.5 h-1.5 bg-white/10"
          }`}
        />
      ))}
    </div>
  );

  if (isPreview && previewDone) {
    return (
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
        <div className="bg-green-500/15 border border-green-500/30 text-green-400 text-sm px-6 py-3 rounded-xl">
          Journey preview complete!
        </div>
      </div>
    );
  }

  // ── N Experience: 5-stage Amplitude-style flow ──
  if (templateType === "amplitude") {
    return (
      <AmplitudeFlow
        assignmentId={assignmentId}
        email={email}
        isPreview={isPreview}
        progress={savedProgressRows}
      />
    );
  }

  // ── Focused Experience (default / Canva style): single-column centered ──
  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col">
      {/* Progress bar */}
      {steps.length > 1 && (
        <div className="w-full h-0.5 bg-white/5">
          <div
            className="h-full bg-blue-500 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Top wordmark */}
      <div className="flex items-center justify-center gap-2 pt-8 pb-2">
        <Shield className="w-4 h-4 text-blue-400" />
        <span className="font-bold text-sm tracking-tight text-white">COGNNA</span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        {/* Step dots */}
        {steps.length > 1 && (
          <div className="flex items-center gap-1.5 mb-8">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`rounded-full transition-all ${
                  i === stepIndex
                    ? "w-6 h-1.5 bg-blue-500"
                    : i < stepIndex
                    ? "w-1.5 h-1.5 bg-blue-500/40"
                    : "w-1.5 h-1.5 bg-white/10"
                }`}
              />
            ))}
          </div>
        )}

        <div className="w-full max-w-lg bg-white/2 border border-white/6 rounded-2xl p-8">
          {stepContent}
        </div>

        <p className="mt-6 text-xs text-slate-600">
          Step {stepIndex + 1} of {steps.length}
        </p>
      </div>
    </div>
  );
}
