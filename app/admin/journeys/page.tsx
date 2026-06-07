"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Map, Plus, Globe, FileEdit, Trash2, Eye, EyeOff, X, BookOpen, Layers,
} from "lucide-react";
import { JOURNEY_TEMPLATES, TemplateId } from "./templates";

interface Journey {
  id: string;
  name: string;
  description: string;
  status: "draft" | "published";
  template_type: string;
  created_at: string;
  updated_at: string;
  assigned_count: number;
  completed_count: number;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const TEMPLATE_COLORS: Record<string, string> = {
  amplitude: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  canva: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  blank: "text-slate-400 bg-slate-500/10 border-slate-500/20",
  custom: "text-slate-400 bg-slate-500/10 border-slate-500/20",
};

const TEMPLATE_LABELS: Record<string, string> = {
  amplitude: "agentic experience",
  canva: "agentic experience focused",
  blank: "blank",
  custom: "custom",
};

export default function JourneysPage() {
  const router = useRouter();
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdminOrOwner, setIsAdminOrOwner] = useState(false);
  const [showTemplateGallery, setShowTemplateGallery] = useState(false);
  const [creating, setCreating] = useState<TemplateId | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = () =>
    fetch("/api/admin/journeys")
      .then((r) => r.json())
      .then((d) => {
        setJourneys(d.journeys || []);
        setLoading(false);
      });

  useEffect(() => {
    load();
    fetch("/api/admin/session")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d?.role === "owner" || d?.role === "admin") setIsAdminOrOwner(true);
      });
  }, []);

  const createJourney = async (templateId: TemplateId) => {
    const template = JOURNEY_TEMPLATES[templateId];
    setCreating(templateId);
    setCreateError(null);
    const res = await fetch("/api/admin/journeys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: template.name, template_type: templateId }),
    });
    const data = await res.json();
    setCreating(null);
    if (res.ok && data.journey?.id) {
      router.push(`/admin/journeys/${data.journey.id}`);
    } else {
      setCreateError(data.error ?? "Failed to create journey");
    }
  };

  const deleteJourney = async (id: string) => {
    await fetch(`/api/admin/journeys/${id}`, { method: "DELETE" });
    setConfirmDelete(null);
    load();
  };

  const togglePublish = async (journey: Journey) => {
    setTogglingId(journey.id);
    setToggleError(null);
    const res = await fetch(`/api/admin/journeys/${journey.id}/publish`, { method: "POST" });
    const data = await res.json();
    setTogglingId(null);
    if (!res.ok) {
      setToggleError(data.error ?? "Failed");
      setTimeout(() => setToggleError(null), 3000);
    } else {
      setJourneys((prev) =>
        prev.map((j) => j.id === journey.id ? { ...j, status: data.status } : j)
      );
    }
  };

  const total = journeys.length;
  const published = journeys.filter((j) => j.status === "published").length;
  const draft = journeys.filter((j) => j.status === "draft").length;
  const totalAssigned = journeys.reduce((s, j) => s + j.assigned_count, 0);

  return (
    <div className="p-8">
      <div className="max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Onboarding Journeys</h1>
            <p className="text-sm text-slate-500 mt-1">Create and manage configurable user onboarding flows.</p>
          </div>
          {isAdminOrOwner && (
            <button
              onClick={() => setShowTemplateGallery(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all"
            >
              <Plus className="w-4 h-4" />
              New Journey
            </button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Journeys", value: total, color: "text-white" },
            { label: "Published", value: published, color: "text-green-400" },
            { label: "Draft", value: draft, color: "text-amber-400" },
            { label: "Total Assignments", value: totalAssigned, color: "text-blue-400" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-[#0a0f1a] border border-white/5 rounded-2xl p-4">
              <p className="text-xs text-slate-500 mb-1">{label}</p>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {toggleError && (
          <div className="mb-4 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {toggleError}
          </div>
        )}

        {/* Table */}
        <div className="bg-[#0a0f1a] border border-white/5 rounded-2xl overflow-hidden">
          {loading ? (
            <div className="flex items-center gap-3 p-8 text-slate-500">
              <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
              Loading journeys...
            </div>
          ) : journeys.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-white/3 border border-white/8 flex items-center justify-center mb-4">
                <Map className="w-7 h-7 text-slate-600" />
              </div>
              <h3 className="text-base font-semibold text-white mb-1">No journeys yet</h3>
              <p className="text-sm text-slate-500 max-w-xs">
                {isAdminOrOwner
                  ? 'Create your first journey by clicking "New Journey".'
                  : "No journeys have been created yet."}
              </p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {["Name", "Status", "Template", "Assigned", "Completed", "Created", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {journeys.map((j) => (
                  <tr key={j.id} className="hover:bg-white/2 transition-colors group">
                    <td className="px-5 py-4">
                      <button
                        onClick={() => router.push(`/admin/journeys/${j.id}`)}
                        className="text-white font-medium hover:text-blue-400 transition-colors text-left"
                      >
                        {j.name}
                      </button>
                      {j.description && (
                        <p className="text-xs text-slate-600 mt-0.5 truncate max-w-[200px]">{j.description}</p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
                          j.status === "published"
                            ? "text-green-400 bg-green-500/10 border-green-500/20"
                            : "text-amber-400 bg-amber-500/10 border-amber-500/20"
                        }`}
                      >
                        {j.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
                          TEMPLATE_COLORS[j.template_type] ?? TEMPLATE_COLORS.custom
                        }`}
                      >
                        {TEMPLATE_LABELS[j.template_type] ?? j.template_type}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-400">{j.assigned_count}</td>
                    <td className="px-5 py-4 text-slate-400">
                      {j.assigned_count > 0
                        ? `${Math.round((j.completed_count / j.assigned_count) * 100)}%`
                        : "—"}
                    </td>
                    <td className="px-5 py-4 text-slate-500">{fmt(j.created_at)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        {/* Edit */}
                        <button
                          onClick={() => router.push(`/admin/journeys/${j.id}`)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all"
                          title="Edit"
                        >
                          <FileEdit className="w-3.5 h-3.5" />
                        </button>

                        {/* Publish toggle */}
                        {isAdminOrOwner && (
                          <button
                            onClick={() => togglePublish(j)}
                            disabled={togglingId === j.id}
                            className={`p-1.5 rounded-lg transition-all disabled:opacity-50 ${
                              j.status === "published"
                                ? "text-amber-500 hover:text-amber-400 hover:bg-amber-500/5"
                                : "text-green-500 hover:text-green-400 hover:bg-green-500/5"
                            }`}
                            title={j.status === "published" ? "Unpublish" : "Publish"}
                          >
                            {j.status === "published"
                              ? <EyeOff className="w-3.5 h-3.5" />
                              : <Globe className="w-3.5 h-3.5" />}
                          </button>
                        )}

                        {/* Delete */}
                        {isAdminOrOwner && (
                          confirmDelete === j.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => deleteJourney(j.id)}
                                className="px-2 py-1 text-xs rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/20 transition-all"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmDelete(null)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDelete(j.id)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/5 transition-all"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Template Gallery Modal */}
      {showTemplateGallery && (
        <div
          className="fixed inset-0 z-50 bg-[#080c14]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) { setShowTemplateGallery(false); setCreateError(null); } }}
        >
          <div className="bg-[#0a0f1a] border border-white/8 rounded-2xl w-full max-w-3xl">
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/5">
              <div>
                <h2 className="text-base font-semibold text-white">Choose an Experience</h2>
                <p className="text-xs text-slate-500 mt-0.5">Start from a pre-built flow or a blank canvas</p>
              </div>
              <button
                onClick={() => { setShowTemplateGallery(false); setCreateError(null); }}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="mx-6 mt-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {createError}
              </div>
            )}

            <div className="p-6 grid grid-cols-3 gap-4">
              {(Object.keys(JOURNEY_TEMPLATES) as TemplateId[]).map((tid) => {
                const t = JOURNEY_TEMPLATES[tid];
                const colorClass = TEMPLATE_COLORS[tid] ?? TEMPLATE_COLORS.custom;
                const Icon = tid === "blank" ? Layers : tid === "amplitude" ? BookOpen : Eye;
                return (
                  <div
                    key={tid}
                    className="bg-white/3 border border-white/8 rounded-xl p-5 flex flex-col gap-3 hover:border-white/15 transition-all"
                  >
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${colorClass}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{t.name}</h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{t.description}</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {t.steps.map((s) => (
                        <span
                          key={s.id}
                          className="px-1.5 py-0.5 rounded text-xs bg-white/5 text-slate-500 border border-white/5"
                        >
                          {s.label}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={() => createJourney(tid)}
                      disabled={creating !== null}
                      className="mt-auto w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-all disabled:opacity-50"
                    >
                      {creating === tid ? "Creating..." : "Use This Template"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
