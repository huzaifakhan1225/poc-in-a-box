"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Plus,
  ChevronDown,
  ChevronUp,
  Trash2,
  Edit2,
  Check,
  X,
  GripVertical,
  ToggleLeft,
  ToggleRight,
  HelpCircle,
} from "lucide-react";

const ICON_OPTIONS = [
  "User", "Users", "Building2", "AlertTriangle", "Shield", "Lock",
  "Settings", "Globe", "Briefcase", "Target", "HelpCircle", "MessageSquare",
  "Star", "Award", "Key", "Database", "Server", "Network",
];

interface Option {
  id: string;
  value: string;
  label: string;
  description: string;
  display_order: number;
}

interface Question {
  id: string;
  question: string;
  subtitle: string;
  icon_name: string;
  display_order: number;
  enabled: boolean;
  onboarding_options: Option[];
}

type EditingQuestion = {
  question: string;
  subtitle: string;
  icon_name: string;
};

type EditingOption = {
  value: string;
  label: string;
  description: string;
};

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [editingQDraft, setEditingQDraft] = useState<EditingQuestion>({ question: "", subtitle: "", icon_name: "HelpCircle" });
  const [editingOptId, setEditingOptId] = useState<string | null>(null);
  const [editingOptDraft, setEditingOptDraft] = useState<EditingOption>({ value: "", label: "", description: "" });
  const [addingOption, setAddingOption] = useState<string | null>(null);
  const [newOption, setNewOption] = useState<EditingOption>({ value: "", label: "", description: "" });
  const [showAddForm, setShowAddForm] = useState(false);
  const [newQ, setNewQ] = useState<EditingQuestion>({ question: "", subtitle: "", icon_name: "User" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchQuestions = useCallback(async () => {
    const res = await fetch("/api/admin/questions");
    const data = await res.json();
    setQuestions(data.questions || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  const api = async (url: string, method: string, body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const d = await res.json();
      throw new Error(d.error || "Request failed");
    }
    return res.json();
  };

  const addQuestion = async () => {
    if (!newQ.question.trim()) return;
    setSaving(true);
    setError("");
    try {
      const maxOrder = questions.reduce((m, q) => Math.max(m, q.display_order), -1);
      await api("/api/admin/questions", "POST", { ...newQ, display_order: maxOrder + 1 });
      setNewQ({ question: "", subtitle: "", icon_name: "User" });
      setShowAddForm(false);
      fetchQuestions();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const saveQuestion = async (id: string) => {
    setSaving(true);
    setError("");
    try {
      await api(`/api/admin/questions/${id}`, "PUT", editingQDraft);
      setEditingQId(null);
      fetchQuestions();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm("Delete this question and all its options?")) return;
    setSaving(true);
    try {
      await api(`/api/admin/questions/${id}`, "DELETE");
      fetchQuestions();
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (q: Question) => {
    await api(`/api/admin/questions/${q.id}`, "PUT", { enabled: !q.enabled });
    fetchQuestions();
  };

  const moveQuestion = async (idx: number, dir: -1 | 1) => {
    const target = questions[idx + dir];
    const current = questions[idx];
    if (!target) return;
    await Promise.all([
      api(`/api/admin/questions/${current.id}`, "PUT", { display_order: target.display_order }),
      api(`/api/admin/questions/${target.id}`, "PUT", { display_order: current.display_order }),
    ]);
    fetchQuestions();
  };

  const addOption = async (questionId: string) => {
    if (!newOption.value.trim() || !newOption.label.trim()) return;
    setSaving(true);
    setError("");
    try {
      const q = questions.find((q) => q.id === questionId);
      const maxOrder = (q?.onboarding_options || []).reduce((m, o) => Math.max(m, o.display_order), -1);
      await api(`/api/admin/questions/${questionId}/options`, "POST", { ...newOption, display_order: maxOrder + 1 });
      setAddingOption(null);
      setNewOption({ value: "", label: "", description: "" });
      fetchQuestions();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const saveOption = async (questionId: string, optionId: string) => {
    setSaving(true);
    setError("");
    try {
      await api(`/api/admin/questions/${questionId}/options/${optionId}`, "PUT", editingOptDraft);
      setEditingOptId(null);
      fetchQuestions();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const deleteOption = async (questionId: string, optionId: string) => {
    if (!confirm("Delete this option?")) return;
    await api(`/api/admin/questions/${questionId}/options/${optionId}`, "DELETE");
    fetchQuestions();
  };

  const moveOption = async (questionId: string, opts: Option[], idx: number, dir: -1 | 1) => {
    const target = opts[idx + dir];
    const current = opts[idx];
    if (!target) return;
    await Promise.all([
      api(`/api/admin/questions/${questionId}/options/${current.id}`, "PUT", { display_order: target.display_order }),
      api(`/api/admin/questions/${questionId}/options/${target.id}`, "PUT", { display_order: current.display_order }),
    ]);
    fetchQuestions();
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-3 text-slate-500">
        <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
        Loading questions...
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Onboarding Questions</h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure the questions and options shown during user onboarding.
          </p>
        </div>
        <button
          onClick={() => { setShowAddForm((v) => !v); setError(""); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-4 py-2.5 text-sm font-semibold transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Question
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {/* Add question form */}
      {showAddForm && (
        <div className="mb-5 bg-blue-500/8 border border-blue-500/20 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">New Question</h3>
          <div className="space-y-3">
            <input
              value={newQ.question}
              onChange={(e) => setNewQ({ ...newQ, question: e.target.value })}
              placeholder="Question text (e.g. What best describes you?)"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/40 text-sm"
            />
            <input
              value={newQ.subtitle}
              onChange={(e) => setNewQ({ ...newQ, subtitle: e.target.value })}
              placeholder="Subtitle (e.g. We'll tailor the sandbox to your role.)"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/40 text-sm"
            />
            <select
              value={newQ.icon_name}
              onChange={(e) => setNewQ({ ...newQ, icon_name: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500/40 text-sm"
            >
              {ICON_OPTIONS.map((name) => (
                <option key={name} value={name} className="bg-[#0a0f1a]">{name}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={addQuestion}
              disabled={saving || !newQ.question.trim()}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl px-4 py-2 text-sm font-semibold transition-all"
            >
              {saving ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Save Question
            </button>
            <button onClick={() => setShowAddForm(false)} className="px-4 py-2 text-sm text-slate-500 hover:text-slate-300 transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {questions.length === 0 && !showAddForm && (
        <div className="bg-white/3 border border-white/7 border-dashed rounded-2xl p-12 text-center">
          <HelpCircle className="w-10 h-10 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No questions yet. Click "Add Question" to create your first one.</p>
        </div>
      )}

      {/* Questions list */}
      <div className="space-y-3">
        {questions.map((q, qi) => {
          const isExpanded = expandedId === q.id;
          const isEditingQ = editingQId === q.id;

          return (
            <div key={q.id} className={`bg-white/3 border rounded-2xl overflow-hidden transition-all ${q.enabled ? "border-white/7" : "border-white/4 opacity-60"}`}>
              {/* Question header */}
              <div className="flex items-center gap-3 px-4 py-3.5">
                {/* Reorder */}
                <div className="flex flex-col gap-0.5 shrink-0">
                  <button onClick={() => moveQuestion(qi, -1)} disabled={qi === 0} className="p-0.5 text-slate-700 hover:text-slate-400 disabled:opacity-30 transition-colors">
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => moveQuestion(qi, 1)} disabled={qi === questions.length - 1} className="p-0.5 text-slate-700 hover:text-slate-400 disabled:opacity-30 transition-colors">
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                <GripVertical className="w-4 h-4 text-slate-700 shrink-0" />

                {isEditingQ ? (
                  <div className="flex-1 flex flex-col gap-2">
                    <input
                      value={editingQDraft.question}
                      onChange={(e) => setEditingQDraft({ ...editingQDraft, question: e.target.value })}
                      className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:border-blue-500/40"
                    />
                    <div className="flex gap-2">
                      <input
                        value={editingQDraft.subtitle}
                        onChange={(e) => setEditingQDraft({ ...editingQDraft, subtitle: e.target.value })}
                        placeholder="Subtitle"
                        className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500/40"
                      />
                      <select
                        value={editingQDraft.icon_name}
                        onChange={(e) => setEditingQDraft({ ...editingQDraft, icon_name: e.target.value })}
                        className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-white text-xs focus:outline-none"
                      >
                        {ICON_OPTIONS.map((n) => (
                          <option key={n} value={n} className="bg-[#0a0f1a]">{n}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">{q.question}</p>
                    <p className="text-xs text-slate-600 truncate">{q.subtitle || "No subtitle"} · Icon: {q.icon_name}</p>
                  </div>
                )}

                <div className="flex items-center gap-1.5 shrink-0">
                  {/* Enable toggle */}
                  <button onClick={() => toggleEnabled(q)} className="p-1.5 text-slate-500 hover:text-slate-300 transition-colors">
                    {q.enabled ? <ToggleRight className="w-4 h-4 text-green-400" /> : <ToggleLeft className="w-4 h-4" />}
                  </button>

                  {isEditingQ ? (
                    <>
                      <button onClick={() => saveQuestion(q.id)} disabled={saving} className="p-1.5 text-green-400 hover:text-green-300 transition-colors">
                        <Check className="w-4 h-4" />
                      </button>
                      <button onClick={() => setEditingQId(null)} className="p-1.5 text-slate-500 hover:text-slate-300 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingQId(q.id);
                        setEditingQDraft({ question: q.question, subtitle: q.subtitle, icon_name: q.icon_name });
                        setExpandedId(q.id);
                      }}
                      className="p-1.5 text-slate-500 hover:text-blue-400 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button onClick={() => deleteQuestion(q.id)} className="p-1.5 text-slate-500 hover:text-red-400 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setExpandedId(isExpanded ? null : q.id)}
                    className="p-1.5 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Options */}
              {isExpanded && (
                <div className="border-t border-white/5 px-4 py-4 space-y-2">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-slate-500">
                      Answer Options ({q.onboarding_options.length})
                    </p>
                    <button
                      onClick={() => { setAddingOption(q.id); setNewOption({ value: "", label: "", description: "" }); }}
                      className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Option
                    </button>
                  </div>

                  {q.onboarding_options.map((opt, oi) => {
                    const isEditingOpt = editingOptId === opt.id;
                    return (
                      <div key={opt.id} className="flex items-start gap-2 bg-white/3 border border-white/6 rounded-xl px-3 py-2.5">
                        {/* Option reorder */}
                        <div className="flex flex-col gap-0.5 mt-0.5 shrink-0">
                          <button onClick={() => moveOption(q.id, q.onboarding_options, oi, -1)} disabled={oi === 0} className="p-0.5 text-slate-700 hover:text-slate-500 disabled:opacity-30">
                            <ChevronUp className="w-3 h-3" />
                          </button>
                          <button onClick={() => moveOption(q.id, q.onboarding_options, oi, 1)} disabled={oi === q.onboarding_options.length - 1} className="p-0.5 text-slate-700 hover:text-slate-500 disabled:opacity-30">
                            <ChevronDown className="w-3 h-3" />
                          </button>
                        </div>

                        {isEditingOpt ? (
                          <div className="flex-1 space-y-2">
                            <div className="flex gap-2">
                              <input
                                value={editingOptDraft.value}
                                onChange={(e) => setEditingOptDraft({ ...editingOptDraft, value: e.target.value })}
                                placeholder="Value (internal)"
                                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500/40"
                              />
                              <input
                                value={editingOptDraft.label}
                                onChange={(e) => setEditingOptDraft({ ...editingOptDraft, label: e.target.value })}
                                placeholder="Label (displayed)"
                                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500/40"
                              />
                            </div>
                            <input
                              value={editingOptDraft.description}
                              onChange={(e) => setEditingOptDraft({ ...editingOptDraft, description: e.target.value })}
                              placeholder="Description"
                              className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500/40"
                            />
                          </div>
                        ) : (
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-slate-200">{opt.label}</p>
                            <p className="text-xs text-slate-600 truncate">{opt.description || "No description"} · value: <code className="font-mono">{opt.value}</code></p>
                          </div>
                        )}

                        <div className="flex items-center gap-1 shrink-0">
                          {isEditingOpt ? (
                            <>
                              <button onClick={() => saveOption(q.id, opt.id)} disabled={saving} className="p-1 text-green-400 hover:text-green-300">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => setEditingOptId(null)} className="p-1 text-slate-500 hover:text-slate-300">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => {
                                setEditingOptId(opt.id);
                                setEditingOptDraft({ value: opt.value, label: opt.label, description: opt.description });
                              }}
                              className="p-1 text-slate-600 hover:text-blue-400 transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button onClick={() => deleteOption(q.id, opt.id)} className="p-1 text-slate-600 hover:text-red-400 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add option form */}
                  {addingOption === q.id && (
                    <div className="bg-blue-500/8 border border-blue-500/20 rounded-xl p-3 space-y-2">
                      <div className="flex gap-2">
                        <input
                          value={newOption.value}
                          onChange={(e) => setNewOption({ ...newOption, value: e.target.value })}
                          placeholder="Value (e.g. CISO)"
                          className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500/40"
                        />
                        <input
                          value={newOption.label}
                          onChange={(e) => setNewOption({ ...newOption, label: e.target.value })}
                          placeholder="Label (e.g. CISO)"
                          className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500/40"
                        />
                      </div>
                      <input
                        value={newOption.description}
                        onChange={(e) => setNewOption({ ...newOption, description: e.target.value })}
                        placeholder="Description (e.g. Risk posture & executive reporting)"
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500/40"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => addOption(q.id)}
                          disabled={saving || !newOption.value.trim() || !newOption.label.trim()}
                          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
                        >
                          <Check className="w-3.5 h-3.5" /> Add
                        </button>
                        <button onClick={() => setAddingOption(null)} className="text-xs text-slate-500 hover:text-slate-300 transition-colors px-2">
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {q.onboarding_options.length === 0 && addingOption !== q.id && (
                    <p className="text-xs text-slate-700 text-center py-2">
                      No options yet — click "Add Option" above.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
