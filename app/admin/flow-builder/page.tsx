"use client";

import { useEffect, useState, useCallback } from "react";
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
} from "lucide-react";

import {
  PALETTE,
  FlowStep,
  ComponentType,
  DEFAULT_SETTINGS,
  StepSettings,
  PaletteItem,
} from "./components";
import StepCard from "./StepCard";
import SettingsPanel from "./SettingsPanel";

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function PaletteDraggable({
  item,
  onAdd,
}: {
  item: PaletteItem;
  onAdd: (type: ComponentType) => void;
}) {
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

export default function FlowBuilderPage() {
  const [steps, setSteps] = useState<FlowStep[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flowName, setFlowName] = useState("Default Flow");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    fetch("/api/admin/onboarding-flow")
      .then((r) => {
        if (r.status === 403) { setForbidden(true); return null; }
        return r.json();
      })
      .then((d) => {
        if (d?.flow) {
          setFlowName(d.flow.name || "Default Flow");
          setSteps(d.flow.steps || []);
        }
        setLoading(false);
      });
    // open first category by default
    setOpenCategories({ [PALETTE[0].label]: true });
  }, []);

  const addStep = useCallback((type: ComponentType) => {
    const id = generateId();
    const defaults = DEFAULT_SETTINGS[type] ?? {};
    const newStep: FlowStep = {
      id,
      type,
      label: type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      settings: { ...defaults },
    };
    setSteps((prev) => [...prev, newStep]);
    setSelectedId(id);
  }, []);

  const updateSettings = useCallback((id: string, patch: Partial<StepSettings>) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, settings: { ...s.settings, ...patch } } : s))
    );
  }, []);

  const deleteStep = useCallback((id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
    setSelectedId((sel) => (sel === id ? null : sel));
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
    const res = await fetch("/api/admin/onboarding-flow", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: flowName, steps }),
    });
    setSaving(false);
    setSaveStatus(res.ok ? "saved" : "error");
    setTimeout(() => setSaveStatus("idle"), 3000);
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
        <p className="text-sm text-slate-500">The Flow Builder is only accessible to Owner and Admin roles.</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* ── LEFT PANEL: Component Palette ── */}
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
                  {open
                    ? <ChevronDown className="w-3 h-3 shrink-0" />
                    : <ChevronRight className="w-3 h-3 shrink-0" />}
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

      {/* ── CENTER PANEL: Canvas ── */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#080c14]">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            <input
              value={flowName}
              onChange={(e) => setFlowName(e.target.value)}
              className="bg-transparent text-white font-semibold text-base focus:outline-none border-b border-transparent focus:border-blue-500/40 transition-colors pr-2 max-w-[240px]"
            />
            <span className="text-xs text-slate-600">{steps.length} component{steps.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="flex items-center gap-3">
            {saveStatus === "saved" && (
              <span className="text-xs text-green-400">Saved</span>
            )}
            {saveStatus === "error" && (
              <span className="text-xs text-red-400">Save failed</span>
            )}
            <button
              onClick={save}
              disabled={saving}
              className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-xl transition-all"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save Flow"}
            </button>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center gap-3 text-slate-500">
              <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
              Loading flow...
            </div>
          ) : steps.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
              <div className="w-16 h-16 rounded-2xl bg-white/3 border border-white/8 flex items-center justify-center mb-4">
                <Plus className="w-8 h-8 text-slate-600" />
              </div>
              <h3 className="text-base font-semibold text-white mb-1">No components yet</h3>
              <p className="text-sm text-slate-500 max-w-xs">
                Click any component from the left panel to add it to your onboarding flow.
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

      {/* ── RIGHT PANEL: Settings ── */}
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
  );
}
