"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  Search, Save, Plus, X, XCircle, ChevronDown, ChevronRight,
  Eye, Globe, EyeOff,
} from "lucide-react";

import {
  PALETTE,
  FlowStep,
  ComponentType,
  DEFAULT_SETTINGS,
  StepSettings,
  PaletteItem,
} from "@/app/admin/flow-builder/components";
import StepCard from "@/app/admin/flow-builder/StepCard";
import SettingsPanel from "@/app/admin/flow-builder/SettingsPanel";
import PreviewModal from "./PreviewModal";

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function PaletteDraggable({ item, onAdd }: { item: PaletteItem; onAdd: (type: ComponentType) => void }) {
  return (
    <button
      type="button"
      onClick={() => onAdd(item.type)}
      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-left group"
    >
      <div className="w-5 h-5 shrink-0 text-slate-500 group-hover:text-slate-300 transition-colors">
        <Plus className="w-full h-full" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-slate-400 group-hover:text-slate-200 transition-colors truncate">
          {item.label}
        </p>
        <p className="text-xs text-slate-700 truncate leading-tight">{item.description}</p>
      </div>
    </button>
  );
}

export default function JourneyEditorPage() {
  const { id } = useParams<{ id: string }>();

  const [steps, setSteps] = useState<FlowStep[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [journeyName, setJourneyName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [templateType, setTemplateType] = useState("");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [publishError, setPublishError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    fetch(`/api/admin/journeys/${id}`)
      .then((r) => {
        if (r.status === 403) { setForbidden(true); return null; }
        return r.json();
      })
      .then((d) => {
        if (d?.journey) {
          setJourneyName(d.journey.name || "");
          setDescription(d.journey.description || "");
          setStatus(d.journey.status ?? "draft");
          setTemplateType(d.journey.template_type || "");
          setSteps(d.journey.steps || []);
        }
        setLoading(false);
      });
    setOpenCategories({ [PALETTE[0].label]: true });
  }, [id]);

  const addStep = useCallback((type: ComponentType) => {
    const newStep: FlowStep = {
      id: generateId(),
      type,
      label: type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      settings: { ...(DEFAULT_SETTINGS[type] ?? {}) },
    };
    setSteps((prev) => [...prev, newStep]);
    setSelectedId(newStep.id);
  }, []);

  const updateSettings = useCallback((stepId: string, patch: Partial<StepSettings>) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === stepId ? { ...s, settings: { ...s.settings, ...patch } } : s))
    );
  }, []);

  const deleteStep = useCallback((stepId: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== stepId));
    setSelectedId((sel) => (sel === stepId ? null : sel));
  }, []);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setSteps((prev) => {
        const oldIndex = prev.findIndex((s) => s.id === active.id);
        const newIndex = prev.findIndex((s) => s.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  }

  async function save() {
    setSaving(true);
    setSaveStatus("idle");
    const res = await fetch(`/api/admin/journeys/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: journeyName, description, steps }),
    });
    setSaving(false);
    setSaveStatus(res.ok ? "saved" : "error");
    setTimeout(() => setSaveStatus("idle"), 3000);
  }

  async function togglePublish() {
    setPublishError(null);
    setPublishing(true);
    const res = await fetch(`/api/admin/journeys/${id}/publish`, { method: "POST" });
    const data = await res.json();
    setPublishing(false);
    if (!res.ok) {
      setPublishError(data.error ?? "Failed to update status");
    } else {
      setStatus(data.status);
    }
  }

  const filteredPalette = PALETTE.map((cat) => ({
    ...cat,
    items: search
      ? cat.items.filter(
          (item) =>
            item.label.toLowerCase().includes(search.toLowerCase()) ||
            item.description.toLowerCase().includes(search.toLowerCase())
        )
      : cat.items,
  })).filter((cat) => cat.items.length > 0);

  const selectedStep = steps.find((s) => s.id === selectedId) ?? null;

  if (forbidden) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
          <XCircle className="w-6 h-6 text-red-400" />
        </div>
        <h2 className="text-lg font-semibold text-white mb-1">Access Denied</h2>
        <p className="text-sm text-slate-500">Journey editing is only accessible to Owner and Admin roles.</p>
      </div>
    );
  }

  return (
    <>
      {showPreview && (
        <PreviewModal
          steps={steps}
          journeyName={journeyName}
          templateType={templateType}
          onClose={() => setShowPreview(false)}
        />
      )}

      <div className="flex h-screen overflow-hidden">
        {/* LEFT PANEL */}
        <aside className="w-64 shrink-0 bg-[#080c14] border-r border-white/5 flex flex-col">
          <div className="px-4 py-4 border-b border-white/5 shrink-0">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Components</p>
            <div className="flex items-center gap-2 bg-white/5 border border-white/8 rounded-lg px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="bg-transparent text-xs text-white placeholder:text-slate-600 focus:outline-none w-full"
              />
              {search && (
                <button onClick={() => setSearch("")} className="text-slate-600 hover:text-slate-400">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {filteredPalette.map((cat) => {
              const open = search ? true : (openCategories[cat.label] ?? false);
              return (
                <div key={cat.label} className="mb-1">
                  <button
                    onClick={() => setOpenCategories((p) => ({ ...p, [cat.label]: !open }))}
                    className="w-full flex items-center gap-2 px-4 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-400 uppercase tracking-wide transition-colors"
                  >
                    {open ? <ChevronDown className="w-3 h-3 shrink-0" /> : <ChevronRight className="w-3 h-3 shrink-0" />}
                    {cat.label}
                    <span className="ml-auto text-slate-700">{cat.items.length}</span>
                  </button>
                  {open && (
                    <div className="px-2">
                      {cat.items.map((item) => (
                        <PaletteDraggable key={item.type} item={item} onAdd={addStep} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER PANEL */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[#080c14]">
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-white/5 shrink-0 space-y-1.5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <input
                  value={journeyName}
                  onChange={(e) => setJourneyName(e.target.value)}
                  placeholder="Journey name"
                  className="bg-transparent text-white font-semibold text-base focus:outline-none border-b border-transparent focus:border-blue-500/40 transition-colors w-full pr-2"
                />
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description..."
                  className="bg-transparent text-slate-500 text-xs focus:outline-none border-b border-transparent focus:border-blue-500/30 transition-colors w-full pr-2 mt-1"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                {/* Status badge */}
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                    status === "published"
                      ? "text-green-400 bg-green-500/10 border-green-500/20"
                      : "text-amber-400 bg-amber-500/10 border-amber-500/20"
                  }`}
                >
                  {status === "published" ? "Published" : "Draft"}
                </span>

                {/* Preview */}
                <button
                  onClick={() => setShowPreview(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-slate-300 border border-white/8 hover:border-white/20 hover:text-white transition-all"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>

                {/* Save */}
                <button
                  onClick={save}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs bg-white/8 hover:bg-white/12 text-white border border-white/10 transition-all disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Save"}
                </button>

                {/* Publish / Unpublish */}
                <button
                  onClick={togglePublish}
                  disabled={publishing}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all disabled:opacity-50 ${
                    status === "published"
                      ? "text-amber-400 bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/15"
                      : "text-green-400 bg-green-500/10 border-green-500/20 hover:bg-green-500/15"
                  }`}
                >
                  {status === "published" ? (
                    <><EyeOff className="w-3.5 h-3.5" />{publishing ? "..." : "Unpublish"}</>
                  ) : (
                    <><Globe className="w-3.5 h-3.5" />{publishing ? "..." : "Publish"}</>
                  )}
                </button>
              </div>
            </div>

            {/* Status messages */}
            <div className="flex items-center gap-3 min-h-[16px]">
              <span className="text-xs text-slate-600">{steps.length} step{steps.length !== 1 ? "s" : ""}</span>
              {saveStatus === "saved" && <span className="text-xs text-green-400">Saved</span>}
              {saveStatus === "error" && <span className="text-xs text-red-400">Save failed</span>}
              {publishError && <span className="text-xs text-red-400">{publishError}</span>}
            </div>
          </div>

          {/* Canvas */}
          <div className="flex-1 overflow-y-auto p-5">
            {loading ? (
              <div className="flex items-center gap-3 text-slate-500">
                <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
                Loading journey...
              </div>
            ) : steps.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
                <div className="w-16 h-16 rounded-2xl bg-white/3 border border-white/8 flex items-center justify-center mb-4">
                  <Plus className="w-8 h-8 text-slate-600" />
                </div>
                <h3 className="text-base font-semibold text-white mb-1">No steps yet</h3>
                <p className="text-sm text-slate-500 max-w-xs">
                  Click any component from the left panel to add it to your journey.
                </p>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis]}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={steps.map((s) => s.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="max-w-2xl mx-auto space-y-2">
                    {steps.map((step, index) => (
                      <StepCard
                        key={step.id}
                        step={step}
                        index={index}
                        isSelected={selectedId === step.id}
                        onClick={() => setSelectedId(selectedId === step.id ? null : step.id)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </main>

        {/* RIGHT PANEL */}
        {selectedStep && (
          <div className="w-72 shrink-0">
            <SettingsPanel
              step={selectedStep}
              onChange={updateSettings}
              onDelete={deleteStep}
              onClose={() => setSelectedId(null)}
            />
          </div>
        )}
      </div>
    </>
  );
}
