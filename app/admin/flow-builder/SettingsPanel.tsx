"use client";

import { FlowStep, StepSettings } from "./components";
import { X, Trash2 } from "lucide-react";

interface Props {
  step: FlowStep;
  onChange: (id: string, settings: Partial<StepSettings>) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-slate-400">{label}</label>
      {children}
    </div>
  );
}

const inputCls =
  "bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/40 w-full";

function OptionsEditor({
  options,
  onChange,
}: {
  options: (string | { value: string; label: string })[];
  onChange: (opts: string[]) => void;
}) {
  const stringOptions = options.map((o) => (typeof o === "string" ? o : o.label));
  return (
    <div className="flex flex-col gap-2">
      {stringOptions.map((opt, i) => (
        <div key={i} className="flex gap-2">
          <input
            className={inputCls}
            value={opt}
            onChange={(e) => {
              const next = [...stringOptions];
              next[i] = e.target.value;
              onChange(next);
            }}
          />
          <button
            type="button"
            onClick={() => onChange(stringOptions.filter((_, j) => j !== i))}
            className="text-slate-600 hover:text-red-400 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...stringOptions, `Option ${stringOptions.length + 1}`])}
        className="text-xs text-blue-400 hover:text-blue-300 text-left transition-colors"
      >
        + Add option
      </button>
    </div>
  );
}

export default function SettingsPanel({ step, onChange, onDelete, onClose }: Props) {
  const s = step.settings;
  const set = (patch: Partial<StepSettings>) => onChange(step.id, patch);

  const hasLabel = [
    "text_input","textarea","email_input","phone_input","number_input","password_input",
    "dropdown","multi_select","radio_buttons","checkboxes","toggle_switch",
    "file_upload","image_upload","document_upload","otp_verification","terms_checkbox","progress_bar",
  ].includes(step.type);

  const hasPlaceholder = [
    "text_input","textarea","email_input","phone_input","number_input","password_input",
  ].includes(step.type);

  const hasRequired = [
    "text_input","textarea","email_input","phone_input","number_input","password_input",
    "dropdown","multi_select","radio_buttons","checkboxes","toggle_switch","terms_checkbox","otp_verification",
  ].includes(step.type);

  const hasHelperText = [
    "text_input","textarea","email_input","phone_input","number_input","dropdown","multi_select",
  ].includes(step.type);

  const hasOptions = [
    "dropdown","multi_select","radio_buttons","checkboxes","preferences_selection","role_selection",
  ].includes(step.type);

  const hasContent = [
    "paragraph","info_card","alert_box","expandable_section","email_verification",
    "consent_section","welcome_screen","kyc_section","review_confirm","success_screen",
  ].includes(step.type);

  const hasTitle = [
    "info_card","expandable_section","email_verification","consent_section",
    "welcome_screen","profile_completion","kyc_section","address_collection",
    "social_links","preferences_selection","role_selection","review_confirm","success_screen",
    "section_wrapper","card_container",
  ].includes(step.type);

  const hasSubtitle = ["welcome_screen"].includes(step.type);

  const hasItems = ["accordion","tabs","stepper"].includes(step.type);

  const hasColumns = ["two_column","grid_layout"].includes(step.type);

  const hasFileSettings = ["file_upload","image_upload","document_upload"].includes(step.type);

  const hasAlertVariant = step.type === "alert_box";

  const hasMinMax = step.type === "number_input";

  const hasHeadingContent = step.type === "heading";

  return (
    <div className="h-full flex flex-col bg-[#0a0f1a] border-l border-white/5">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/5 shrink-0">
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Settings</p>
          <p className="text-sm font-semibold text-white mt-0.5 capitalize">{step.type.replace(/_/g, " ")}</p>
        </div>
        <button onClick={onClose} className="text-slate-600 hover:text-slate-400 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Fields */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {hasLabel && (
          <Field label="Label">
            <input className={inputCls} value={s.label ?? ""} onChange={(e) => set({ label: e.target.value })} />
          </Field>
        )}

        {hasHeadingContent && (
          <Field label="Heading Text">
            <input className={inputCls} value={s.content ?? ""} onChange={(e) => set({ content: e.target.value })} />
          </Field>
        )}

        {hasTitle && (
          <Field label="Title">
            <input className={inputCls} value={s.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
          </Field>
        )}

        {hasSubtitle && (
          <Field label="Subtitle">
            <input className={inputCls} value={s.subtitle ?? ""} onChange={(e) => set({ subtitle: e.target.value })} />
          </Field>
        )}

        {hasContent && (
          <Field label="Content">
            <textarea
              className={`${inputCls} resize-none`}
              rows={3}
              value={s.content ?? ""}
              onChange={(e) => set({ content: e.target.value })}
            />
          </Field>
        )}

        {hasPlaceholder && (
          <Field label="Placeholder">
            <input className={inputCls} value={s.placeholder ?? ""} onChange={(e) => set({ placeholder: e.target.value })} />
          </Field>
        )}

        {hasHelperText && (
          <Field label="Helper Text">
            <input className={inputCls} value={s.helperText ?? ""} onChange={(e) => set({ helperText: e.target.value })} placeholder="Optional hint text..." />
          </Field>
        )}

        {hasRequired && (
          <Field label="Required">
            <label className="flex items-center gap-2 cursor-pointer">
              <div
                onClick={() => set({ required: !s.required })}
                className={`w-9 h-5 rounded-full relative transition-colors cursor-pointer ${s.required ? "bg-blue-500" : "bg-white/10"}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${s.required ? "translate-x-4.5" : "translate-x-0.5"}`} />
              </div>
              <span className="text-sm text-slate-400">{s.required ? "Required" : "Optional"}</span>
            </label>
          </Field>
        )}

        {hasOptions && (
          <Field label="Options">
            <OptionsEditor options={s.options ?? []} onChange={(opts) => set({ options: opts })} />
          </Field>
        )}

        {hasItems && (
          <Field label={step.type === "stepper" ? "Steps" : "Items"}>
            <OptionsEditor
              options={s.items ?? s.steps ?? []}
              onChange={(items) => set(step.type === "stepper" ? { steps: items } : { items })}
            />
          </Field>
        )}

        {hasColumns && (
          <Field label="Columns">
            <input
              type="number"
              className={inputCls}
              value={s.columns ?? 2}
              min={1}
              max={6}
              onChange={(e) => set({ columns: parseInt(e.target.value) || 2 })}
            />
          </Field>
        )}

        {hasMinMax && (
          <>
            <Field label="Min Value">
              <input type="number" className={inputCls} value={s.min ?? ""} onChange={(e) => set({ min: parseFloat(e.target.value) })} />
            </Field>
            <Field label="Max Value">
              <input type="number" className={inputCls} value={s.max ?? ""} onChange={(e) => set({ max: parseFloat(e.target.value) })} />
            </Field>
          </>
        )}

        {hasFileSettings && (
          <>
            <Field label="Accepted Types">
              <input className={inputCls} value={s.accept ?? "*/*"} onChange={(e) => set({ accept: e.target.value })} placeholder="e.g. image/*, .pdf" />
            </Field>
            <Field label="Max Size (MB)">
              <input type="number" className={inputCls} value={s.maxSizeMb ?? 10} min={1} onChange={(e) => set({ maxSizeMb: parseInt(e.target.value) || 10 })} />
            </Field>
          </>
        )}

        {hasAlertVariant && (
          <Field label="Variant">
            <select
              className={inputCls}
              value={s.variant ?? "info"}
              onChange={(e) => set({ variant: e.target.value as StepSettings["variant"] })}
            >
              {["info","warning","success","error"].map((v) => (
                <option key={v} value={v} className="bg-[#0f1623]">{v}</option>
              ))}
            </select>
          </Field>
        )}

        {/* Conditional visibility */}
        <div className="pt-2 border-t border-white/5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Conditional Visibility</p>
          <div className="space-y-3">
            <Field label="Show when field ID equals">
              <input
                className={inputCls}
                value={s.conditionalField ?? ""}
                onChange={(e) => set({ conditionalField: e.target.value })}
                placeholder="field-id"
              />
            </Field>
            <Field label="Value">
              <input
                className={inputCls}
                value={s.conditionalValue ?? ""}
                onChange={(e) => set({ conditionalValue: e.target.value })}
                placeholder="expected value"
              />
            </Field>
          </div>
        </div>
      </div>

      {/* Delete */}
      <div className="px-4 py-3 border-t border-white/5 shrink-0">
        <button
          onClick={() => onDelete(step.id)}
          className="w-full flex items-center justify-center gap-2 text-sm text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 py-2 rounded-lg transition-all"
        >
          <Trash2 className="w-4 h-4" />
          Remove Component
        </button>
      </div>
    </div>
  );
}
