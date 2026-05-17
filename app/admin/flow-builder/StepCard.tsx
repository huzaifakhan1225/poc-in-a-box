"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical, Settings2,
  Type, AlignLeft, Mail, Phone, Hash, Lock,
  ChevronDown, ListChecks, CircleDot, CheckSquare, ToggleRight,
  Upload, Image, FileText,
  Heading, Text, Minus, Info, AlertTriangle,
  Layers, BarChart2, ChevronsUpDown, PanelTop, Expand,
  KeyRound, MailCheck, FileCheck, ShieldCheck,
  Columns2, Square, SquareDashedBottom, Grid2X2,
  Sparkles, UserCheck, BadgeCheck, MapPin, Share2,
  SlidersHorizontal, Users, ClipboardCheck, PartyPopper,
} from "lucide-react";
import { ComponentType, FlowStep } from "./components";

const ICON_MAP: Record<ComponentType, React.ElementType> = {
  text_input: Type,
  textarea: AlignLeft,
  email_input: Mail,
  phone_input: Phone,
  number_input: Hash,
  password_input: Lock,
  dropdown: ChevronDown,
  multi_select: ListChecks,
  radio_buttons: CircleDot,
  checkboxes: CheckSquare,
  toggle_switch: ToggleRight,
  file_upload: Upload,
  image_upload: Image,
  document_upload: FileText,
  heading: Heading,
  paragraph: Text,
  divider: Minus,
  info_card: Info,
  alert_box: AlertTriangle,
  stepper: Layers,
  progress_bar: BarChart2,
  accordion: ChevronsUpDown,
  tabs: PanelTop,
  expandable_section: Expand,
  otp_verification: KeyRound,
  email_verification: MailCheck,
  terms_checkbox: FileCheck,
  consent_section: ShieldCheck,
  two_column: Columns2,
  section_wrapper: Square,
  card_container: SquareDashedBottom,
  grid_layout: Grid2X2,
  welcome_screen: Sparkles,
  profile_completion: UserCheck,
  kyc_section: BadgeCheck,
  address_collection: MapPin,
  social_links: Share2,
  preferences_selection: SlidersHorizontal,
  role_selection: Users,
  review_confirm: ClipboardCheck,
  success_screen: PartyPopper,
};

const COLOR_MAP: Record<string, string> = {
  text_input: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  textarea: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  email_input: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  phone_input: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  number_input: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  password_input: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  dropdown: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  multi_select: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  radio_buttons: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  checkboxes: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  toggle_switch: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  file_upload: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  image_upload: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  document_upload: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  heading: "text-slate-300 bg-white/5 border-white/10",
  paragraph: "text-slate-300 bg-white/5 border-white/10",
  divider: "text-slate-400 bg-white/5 border-white/10",
  info_card: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  alert_box: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  stepper: "text-green-400 bg-green-500/10 border-green-500/20",
  progress_bar: "text-green-400 bg-green-500/10 border-green-500/20",
  accordion: "text-green-400 bg-green-500/10 border-green-500/20",
  tabs: "text-green-400 bg-green-500/10 border-green-500/20",
  expandable_section: "text-green-400 bg-green-500/10 border-green-500/20",
  otp_verification: "text-red-400 bg-red-500/10 border-red-500/20",
  email_verification: "text-red-400 bg-red-500/10 border-red-500/20",
  terms_checkbox: "text-red-400 bg-red-500/10 border-red-500/20",
  consent_section: "text-red-400 bg-red-500/10 border-red-500/20",
  two_column: "text-slate-400 bg-white/5 border-white/10",
  section_wrapper: "text-slate-400 bg-white/5 border-white/10",
  card_container: "text-slate-400 bg-white/5 border-white/10",
  grid_layout: "text-slate-400 bg-white/5 border-white/10",
  welcome_screen: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  profile_completion: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  kyc_section: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  address_collection: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  social_links: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  preferences_selection: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  role_selection: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  review_confirm: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  success_screen: "text-pink-400 bg-pink-500/10 border-pink-500/20",
};

function ComponentPreview({ step }: { step: FlowStep }) {
  const s = step.settings;

  switch (step.type) {
    case "text_input":
    case "email_input":
    case "phone_input":
    case "number_input":
      return (
        <div className="mt-2 bg-white/5 border border-white/8 rounded-lg px-3 py-2 text-xs text-slate-600 pointer-events-none">
          {s.placeholder || "Input field"}
        </div>
      );
    case "textarea":
      return (
        <div className="mt-2 bg-white/5 border border-white/8 rounded-lg px-3 py-2 text-xs text-slate-600 h-10 pointer-events-none">
          {s.placeholder || "Text area"}
        </div>
      );
    case "password_input":
      return (
        <div className="mt-2 bg-white/5 border border-white/8 rounded-lg px-3 py-2 text-xs text-slate-600 pointer-events-none">
          ••••••••
        </div>
      );
    case "dropdown":
      return (
        <div className="mt-2 bg-white/5 border border-white/8 rounded-lg px-3 py-2 text-xs text-slate-600 flex items-center justify-between pointer-events-none">
          <span>{s.label || "Select..."}</span>
          <ChevronDown className="w-3 h-3" />
        </div>
      );
    case "multi_select": {
      const opts = (s.options || ["Option A", "Option B"]).map((o) => typeof o === "string" ? o : o.label);
      return (
        <div className="mt-2 flex flex-wrap gap-1 pointer-events-none">
          {opts.slice(0, 3).map((o) => (
            <span key={o} className="text-xs bg-white/8 border border-white/10 rounded-md px-2 py-0.5 text-slate-500">{o}</span>
          ))}
        </div>
      );
    }
    case "radio_buttons": {
      const opts = (s.options || ["Option A", "Option B"]).map((o) => typeof o === "string" ? o : o.label);
      return (
        <div className="mt-2 space-y-1 pointer-events-none">
          {opts.slice(0, 2).map((o) => (
            <div key={o} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full border border-white/20" />
              <span className="text-xs text-slate-500">{o}</span>
            </div>
          ))}
        </div>
      );
    }
    case "checkboxes": {
      const opts = (s.options || ["Option A", "Option B"]).map((o) => typeof o === "string" ? o : o.label);
      return (
        <div className="mt-2 space-y-1 pointer-events-none">
          {opts.slice(0, 2).map((o) => (
            <div key={o} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded border border-white/20" />
              <span className="text-xs text-slate-500">{o}</span>
            </div>
          ))}
        </div>
      );
    }
    case "toggle_switch":
      return (
        <div className="mt-2 flex items-center gap-2 pointer-events-none">
          <div className="w-8 h-4 bg-white/10 rounded-full" />
          <span className="text-xs text-slate-500">{s.label || "Toggle"}</span>
        </div>
      );
    case "heading":
      return <p className="mt-1 text-base font-bold text-white pointer-events-none">{s.content || "Heading"}</p>;
    case "paragraph":
      return <p className="mt-1 text-xs text-slate-400 leading-relaxed pointer-events-none">{s.content || "Paragraph text"}</p>;
    case "divider":
      return <hr className="mt-2 border-white/10 pointer-events-none" />;
    case "info_card":
      return (
        <div className="mt-2 bg-cyan-500/5 border border-cyan-500/20 rounded-lg p-2 pointer-events-none">
          <p className="text-xs font-semibold text-cyan-400">{s.title || "Info"}</p>
          <p className="text-xs text-slate-500 mt-0.5">{s.content || "Information content"}</p>
        </div>
      );
    case "alert_box": {
      const variantCls: Record<string, string> = {
        info: "bg-blue-500/5 border-blue-500/20 text-blue-400",
        warning: "bg-yellow-500/5 border-yellow-500/20 text-yellow-400",
        success: "bg-green-500/5 border-green-500/20 text-green-400",
        error: "bg-red-500/5 border-red-500/20 text-red-400",
      };
      return (
        <div className={`mt-2 border rounded-lg p-2 pointer-events-none ${variantCls[s.variant || "info"]}`}>
          <p className="text-xs">{s.content || "Alert message"}</p>
        </div>
      );
    }
    case "progress_bar":
      return (
        <div className="mt-2 pointer-events-none">
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full w-2/3 bg-blue-500 rounded-full" />
          </div>
        </div>
      );
    case "stepper":
      return (
        <div className="mt-2 flex items-center gap-1 pointer-events-none">
          {(s.steps || ["1","2","3"]).slice(0, 4).map((step, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${i === 0 ? "bg-blue-500 text-white" : "bg-white/10 text-slate-500"}`}>{i+1}</div>
              {i < (s.steps || []).length - 1 && <div className="w-4 h-px bg-white/10" />}
            </div>
          ))}
        </div>
      );
    case "otp_verification":
      return (
        <div className="mt-2 flex gap-1.5 pointer-events-none">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="w-7 h-8 bg-white/5 border border-white/10 rounded-lg" />
          ))}
        </div>
      );
    case "welcome_screen":
      return (
        <div className="mt-2 pointer-events-none">
          <p className="text-sm font-bold text-white">{s.title || "Welcome!"}</p>
          <p className="text-xs text-slate-500 mt-0.5">{s.subtitle || "Subtitle"}</p>
        </div>
      );
    case "success_screen":
      return (
        <div className="mt-2 flex items-center gap-2 pointer-events-none">
          <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
            <span className="text-sm">✓</span>
          </div>
          <div>
            <p className="text-xs font-semibold text-white">{s.title || "Done!"}</p>
            <p className="text-xs text-slate-500">{s.content || "Success message"}</p>
          </div>
        </div>
      );
    case "terms_checkbox":
      return (
        <div className="mt-2 flex items-start gap-2 pointer-events-none">
          <div className="w-3 h-3 rounded border border-white/20 mt-0.5 shrink-0" />
          <p className="text-xs text-slate-500">{s.label || "I agree to the Terms & Conditions"}</p>
        </div>
      );
    case "file_upload":
    case "image_upload":
    case "document_upload":
      return (
        <div className="mt-2 border border-dashed border-white/15 rounded-lg p-3 flex flex-col items-center gap-1 pointer-events-none">
          <Upload className="w-4 h-4 text-slate-600" />
          <p className="text-xs text-slate-600">Drop file here or click to upload</p>
          {s.maxSizeMb && <p className="text-xs text-slate-700">Max {s.maxSizeMb}MB</p>}
        </div>
      );
    case "two_column":
      return (
        <div className="mt-2 grid grid-cols-2 gap-2 pointer-events-none">
          <div className="h-8 bg-white/5 border border-white/8 rounded-lg" />
          <div className="h-8 bg-white/5 border border-white/8 rounded-lg" />
        </div>
      );
    case "grid_layout":
      return (
        <div className="mt-2 grid grid-cols-3 gap-1 pointer-events-none">
          {Array.from({ length: s.columns ?? 3 }).map((_, i) => (
            <div key={i} className="h-6 bg-white/5 border border-white/8 rounded" />
          ))}
        </div>
      );
    default:
      return null;
  }
}

interface StepCardProps {
  step: FlowStep;
  index: number;
  isSelected: boolean;
  onClick: () => void;
}

export default function StepCard({ step, index, isSelected, onClick }: StepCardProps) {
  const {
    attributes, listeners, setNodeRef,
    transform, transition, isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : "auto",
  };

  const color = COLOR_MAP[step.type] || "text-slate-400 bg-white/5 border-white/10";
  const Icon = ICON_MAP[step.type];
  const label = step.settings.label || step.settings.title || step.settings.content?.slice(0, 30) || step.label;

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onClick}
      className={`group relative bg-white/3 border rounded-xl p-3.5 cursor-pointer transition-all select-none ${
        isSelected
          ? "border-blue-500/40 bg-blue-500/5"
          : "border-white/7 hover:border-white/12 hover:bg-white/5"
      } ${isDragging ? "shadow-2xl" : ""}`}
    >
      <div className="flex items-start gap-3">
        {/* Drag handle */}
        <div
          {...attributes}
          {...listeners}
          className="shrink-0 mt-0.5 cursor-grab active:cursor-grabbing text-slate-700 hover:text-slate-500 transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${color}`}>
              {Icon && <Icon className="w-3 h-3" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white leading-tight truncate">{label}</p>
              <p className="text-xs text-slate-600 capitalize">{step.type.replace(/_/g, " ")}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs text-slate-700 font-medium">#{index + 1}</span>
              {isSelected && (
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              )}
            </div>
          </div>

          <ComponentPreview step={step} />

          {/* Tags */}
          <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
            {step.settings.required && (
              <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded-md">Required</span>
            )}
            {step.settings.conditionalField && (
              <span className="text-xs bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-1.5 py-0.5 rounded-md">Conditional</span>
            )}
            {(step.settings.options?.length || step.settings.items?.length || step.settings.steps?.length)
              ? <span className="text-xs text-slate-700">{(step.settings.options || step.settings.items || step.settings.steps)!.length} options</span>
              : null}
          </div>
        </div>

        {/* Settings icon */}
        <Settings2 className="w-3.5 h-3.5 text-slate-700 group-hover:text-slate-500 transition-colors shrink-0 mt-0.5" />
      </div>
    </div>
  );
}
