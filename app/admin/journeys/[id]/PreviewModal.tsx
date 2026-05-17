"use client";

import { X } from "lucide-react";
import type { FlowStep } from "@/app/admin/flow-builder/components";
import JourneyRenderer from "@/app/onboarding/JourneyRenderer";

interface Props {
  steps: FlowStep[];
  journeyName: string;
  templateType?: string;
  onClose: () => void;
}

export default function PreviewModal({ steps, journeyName, templateType, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 bg-[#080c14] flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-white/5 bg-[#0a0f1a]">
        <div className="flex items-center gap-3">
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500/15 border border-amber-500/25 text-amber-400 tracking-wide">
            PREVIEW MODE
          </span>
          <span className="text-sm text-slate-400">{journeyName}</span>
        </div>
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-slate-400 hover:text-white border border-white/8 hover:border-white/20 transition-all"
        >
          <X className="w-4 h-4" />
          Exit Preview
        </button>
      </div>

      {/* Renderer */}
      <div className="flex-1 overflow-auto">
        <JourneyRenderer
          steps={steps}
          isPreview={true}
          onComplete={() => {}}
          assignmentId=""
          email=""
          tenantHint=""
          templateType={templateType}
        />
      </div>
    </div>
  );
}
