"use client";

import { useEffect, useState, useCallback } from "react";
import { CheckCircle, Clock, Search, X, Plus, Trash2, Download } from "lucide-react";

interface Lead {
  id: string;
  email: string;
  phone: string | null;
  persona: string | null;
  industry: string | null;
  company_size: string | null;
  main_challenge: string | null;
  otp_verified_at: string | null;
  completed_at: string | null;
  created_at: string;
  has_sizing?: boolean;
  sizing?: any;
}

interface Assignment {
  id: string;
  journey_id: string;
  journey_name: string;
  step_count: number;
  sequence_order: number;
  assigned_at: string;
  started_at: string | null;
  completed_at: string | null;
  status: "not_started" | "in_progress" | "completed";
  completion_percentage: number;
}

interface PublishedJourney {
  id: string;
  name: string;
  status: string;
}

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

const STATUS_LABEL: Record<Assignment["status"], string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  completed: "Completed",
};

const STATUS_COLOR: Record<Assignment["status"], string> = {
  not_started: "text-slate-400",
  in_progress: "text-blue-400",
  completed: "text-green-400",
};

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isAdminOrOwner, setIsAdminOrOwner] = useState(false);

  // Slide-out panel state
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [panelLoading, setPanelLoading] = useState(false);
  const [publishedJourneys, setPublishedJourneys] = useState<PublishedJourney[]>([]);
  const [assignJourneyId, setAssignJourneyId] = useState("");
  const [assignOrder, setAssignOrder] = useState(1);
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [confirmDeleteLead, setConfirmDeleteLead] = useState<string | null>(null);

  // Sizing questionnaire assessment states
  const [sizingAssessment, setSizingAssessment] = useState<any>(null);
  const [sizingLoading, setSizingLoading] = useState(false);

  // Selected lead IDs for selective CSV export
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());

  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    fetch("/api/admin/leads")
      .then((r) => r.json())
      .then((d) => {
        setLeads(d.leads || []);
        setLoading(false);
      });

    fetch("/api/admin/session")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d?.role === "owner" || d?.role === "admin") setIsAdminOrOwner(true);
      });

    fetch("/api/admin/journeys")
      .then((r) => r.json())
      .then((d) => {
        setPublishedJourneys((d.journeys || []).filter((j: PublishedJourney) => j.status === "published"));
      });
  }, []);

  const loadAssignments = useCallback(async (leadId: string) => {
    setPanelLoading(true);
    const res = await fetch(`/api/admin/leads/${leadId}/assignments`);
    const data = await res.json();
    setAssignments(data.assignments || []);
    setPanelLoading(false);
  }, []);

  const loadSizingAssessment = async (leadId: string) => {
    setSizingLoading(true);
    setSizingAssessment(null);
    try {
      const res = await fetch(`/api/admin/leads/${leadId}/sizing`);
      if (res.ok) {
        const data = await res.json();
        if (data.assessments && data.assessments.length > 0) {
          setSizingAssessment(data.assessments[0]);
        }
      }
    } catch (err) {
      console.error("Failed to load sizing assessment", err);
    } finally {
      setSizingLoading(false);
    }
  };

  const openPanel = (lead: Lead) => {
    setSelectedLead(lead);
    setAssignJourneyId("");
    setAssignOrder(1);
    setAssignError(null);
    loadAssignments(lead.id);
    loadSizingAssessment(lead.id);
  };

  const closePanel = () => {
    setSelectedLead(null);
    setAssignments([]);
    setSizingAssessment(null);
    setConfirmDeleteLead(null);
  };

  const assignJourney = async () => {
    if (!selectedLead || !assignJourneyId) return;
    setAssigning(true);
    setAssignError(null);
    const res = await fetch(`/api/admin/leads/${selectedLead.id}/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ journey_id: assignJourneyId, sequence_order: assignOrder }),
    });
    const data = await res.json();
    setAssigning(false);
    if (!res.ok) {
      setAssignError(data.error ?? "Failed to assign journey");
    } else {
      setAssignJourneyId("");
      setAssignOrder(1);
      loadAssignments(selectedLead.id);
    }
  };

  const removeAssignment = async (assignmentId: string) => {
    if (!selectedLead) return;
    setRemovingId(assignmentId);
    await fetch(`/api/admin/leads/${selectedLead.id}/assignments/${assignmentId}`, {
      method: "DELETE",
    });
    setRemovingId(null);
    loadAssignments(selectedLead.id);
  };

  const deleteLead = async (id: string) => {
    await fetch(`/api/admin/leads/${id}`, { method: "DELETE" });
    setConfirmDeleteLead(null);
    setLeads((prev) => prev.filter((l) => l.id !== id));
    if (selectedLead?.id === id) closePanel();
  };

  const filtered = leads.filter((l) => {
    const q = search.toLowerCase();
    const matchSearch =
      l.email.toLowerCase().includes(q) ||
      (l.phone || "").toLowerCase().includes(q) ||
      (l.persona || "").toLowerCase().includes(q) ||
      (l.industry || "").toLowerCase().includes(q);

    const created = new Date(l.created_at);
    const from = new Date(dateFrom);
    const to = new Date(dateTo);
    to.setHours(23, 59, 59, 999);
    const matchDate = created >= from && created <= to;

    return matchSearch && matchDate;
  });

  const downloadCSV = () => {
    const targets = selectedLeadIds.size > 0
      ? filtered.filter((l) => selectedLeadIds.has(l.id))
      : filtered;

    const headers = [
      "Email",
      "Phone",
      "Persona",
      "Industry",
      "Company Size",
      "Challenge",
      "Status",
      "Joined",
      "Sizing Submitted",
      "Sizing Company Name",
      "Sizing Employees",
      "Sizing Endpoints",
      "Sizing Kubernetes Nodes",
      "Sizing Environment Type",
      "Sizing Connection Type",
      "Sizing Log Retention",
      "Sizing Daily Ingestion (GB)",
      "Sizing Support Hours",
      "Sizing EDR Required",
      "Sizing DFIR Hours",
      "Sizing Log Discovery Required",
      "Sizing Current SIEM/EDR",
      "Sizing Air-Gapped",
      "Sizing Agentless Integrations"
    ];

    const rows = targets.map((l) => {
      const sz = l.sizing;
      const hasSizing = l.has_sizing ? "Yes" : "No";
      const integrationsStr = sz && Array.isArray(sz.integrations)
        ? sz.integrations.join(" | ")
        : "";

      return [
        l.email,
        l.phone || "",
        l.persona || "",
        l.industry || "",
        l.company_size || "",
        l.main_challenge || "",
        l.completed_at ? "Completed" : l.otp_verified_at ? "Verified" : "Pending",
        new Date(l.created_at).toLocaleDateString("en-GB"),
        hasSizing,
        sz?.company_name || "",
        sz?.employee_count || "",
        sz?.endpoints_count || "",
        sz?.worker_nodes_count || "",
        sz?.environment_type || "",
        sz?.connection_type || "",
        sz?.retention_period || "",
        sz?.daily_ingestion_volume || "",
        sz?.support_hours || "",
        sz?.edr_required || "",
        sz?.dfir_hours || "",
        sz?.log_visibility_required || "",
        sz?.current_siem_edr || "",
        sz?.air_gapped || "",
        integrationsStr,
      ];
    });

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const prefix = selectedLeadIds.size > 0 ? "selected_leads" : "leads";
    a.download = `${prefix}_${dateFrom}_to_${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setSelectedLeadIds(new Set());
  };

  const completed = leads.filter((l) => l.completed_at).length;
  const verified = leads.filter((l) => l.otp_verified_at).length;

  return (
    <div className="p-8 relative">
      <div className="max-w-6xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Leads</h1>
            <p className="text-sm text-slate-500 mt-1">All users who have accessed the sandbox.</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-500">{leads.length} total</span>
            <span className="text-blue-400">{verified} verified</span>
            <span className="text-green-400">{completed} completed</span>
          </div>
        </div>

        {/* Toolbar: search + date range + export */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by email, phone, persona, or industry..."
              className="w-full bg-white/3 border border-white/7 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/30 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 whitespace-nowrap">From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-white/3 border border-white/7 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500/30 [color-scheme:dark]"
            />
            <span className="text-xs text-slate-500 whitespace-nowrap">To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-white/3 border border-white/7 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500/30 [color-scheme:dark]"
            />
          </div>

          <button
            onClick={downloadCSV}
            disabled={selectedLeadIds.size === 0 ? filtered.length === 0 : false}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm transition-all whitespace-nowrap ${
              selectedLeadIds.size > 0
                ? "bg-blue-600 border border-blue-500/50 text-white hover:bg-blue-500"
                : "bg-white/5 border border-white/8 text-slate-300 hover:text-white hover:bg-white/8 disabled:opacity-40 disabled:cursor-not-allowed"
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            {selectedLeadIds.size > 0
              ? `Export Selected (${selectedLeadIds.size})`
              : "Export CSV"}
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 text-slate-500">
            <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
            Loading leads...
          </div>
        ) : (
          <div className="bg-white/3 border border-white/7 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm min-w-[1080px]">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="w-12 px-5 py-3.5">
                    <input
                      type="checkbox"
                      checked={filtered.length > 0 && filtered.every((l) => selectedLeadIds.has(l.id))}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedLeadIds(new Set(filtered.map((l) => l.id)));
                        } else {
                          setSelectedLeadIds(new Set());
                        }
                      }}
                      className="rounded bg-white/5 border border-white/10 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                    />
                  </th>
                  <th className="text-left text-xs font-medium text-slate-500 px-5 py-3.5 whitespace-nowrap">Email</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Phone</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Persona</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Industry</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Company Size</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Challenge</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Status</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Journey</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Joined</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="text-center text-slate-600 px-5 py-12">
                      {search ? "No leads match your search." : "No leads yet."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => openPanel(lead)}
                      className="hover:bg-white/2 transition-colors cursor-pointer"
                    >
                      <td className="w-12 px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedLeadIds.has(lead.id)}
                          onChange={(e) => {
                            const next = new Set(selectedLeadIds);
                            if (e.target.checked) {
                              next.add(lead.id);
                            } else {
                              next.delete(lead.id);
                            }
                            setSelectedLeadIds(next);
                          }}
                          className="rounded bg-white/5 border border-white/10 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-xs text-slate-400 font-medium shrink-0">
                            {lead.email[0].toUpperCase()}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-slate-200 text-sm">{lead.email}</span>
                            {lead.has_sizing && (
                              <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded mt-0.5 w-fit">
                                Sizing assessment filed
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-400 font-mono text-xs">{lead.phone || <span className="text-slate-700">—</span>}</td>
                      <td className="px-4 py-3.5 text-slate-400">{lead.persona || <span className="text-slate-700">—</span>}</td>
                      <td className="px-4 py-3.5 text-slate-400">{lead.industry || <span className="text-slate-700">—</span>}</td>
                      <td className="px-4 py-3.5 text-slate-400">{lead.company_size || <span className="text-slate-700">—</span>}</td>
                      <td className="px-4 py-3.5 text-slate-400 max-w-36 truncate">{lead.main_challenge || <span className="text-slate-700">—</span>}</td>
                      <td className="px-4 py-3.5">
                        {lead.completed_at ? (
                          <span className="flex items-center gap-1.5 text-xs text-green-400 font-medium">
                            <CheckCircle className="w-3 h-3" /> Completed
                          </span>
                        ) : lead.otp_verified_at ? (
                          <span className="flex items-center gap-1.5 text-xs text-blue-400 font-medium">
                            <Clock className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-500">View →</span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{fmt(lead.created_at)}</td>
                      <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                        {isAdminOrOwner && (
                          <div className="flex items-center gap-1">
                            {confirmDeleteLead === lead.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => deleteLead(lead.id)}
                                  className="px-2 py-1 text-xs rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/20 transition-all"
                                >
                                  Confirm
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteLead(null)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setConfirmDeleteLead(lead.id)}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/5 transition-all"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-out panel backdrop */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-30 bg-black/20"
          onClick={closePanel}
        />
      )}

      {/* Slide-out panel */}
      {selectedLead && (
        <div className="fixed inset-y-0 right-0 w-96 bg-[#0a0f1a] border-l border-white/5 z-40 flex flex-col overflow-hidden">
          {/* Panel header */}
          <div className="flex items-start justify-between px-5 py-4 border-b border-white/5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-xs text-slate-400 font-medium shrink-0">
                  {selectedLead.email[0].toUpperCase()}
                </div>
                <p className="text-sm font-medium text-white truncate">{selectedLead.email}</p>
              </div>
              {selectedLead.phone && (
                <p className="text-xs text-slate-400 mt-1 font-mono">{selectedLead.phone}</p>
              )}
              <p className="text-xs text-slate-600 mt-1">Joined {fmt(selectedLead.created_at)}</p>
              {selectedLead.otp_verified_at && (
                <p className="text-xs text-blue-400 mt-0.5">OTP verified {fmt(selectedLead.otp_verified_at)}</p>
              )}
            </div>
            <button
              onClick={closePanel}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Assignments section */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Assigned Journeys</h3>

            {panelLoading ? (
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <div className="w-3 h-3 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
                Loading...
              </div>
            ) : assignments.length === 0 ? (
              <p className="text-xs text-slate-600">No journeys assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {assignments.map((a) => (
                  <div key={a.id} className="bg-white/3 border border-white/5 rounded-xl p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{a.journey_name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Sequence #{a.sequence_order} · {a.step_count} steps
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-medium ${STATUS_COLOR[a.status]}`}>
                          {STATUS_LABEL[a.status]}
                        </span>
                        {isAdminOrOwner && (
                          <button
                            onClick={() => removeAssignment(a.id)}
                            disabled={removingId === a.id}
                            className="text-slate-600 hover:text-red-400 transition-colors disabled:opacity-50"
                            title="Remove assignment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            a.status === "completed" ? "bg-green-500" : "bg-blue-500"
                          }`}
                          style={{ width: `${a.completion_percentage}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-600">{a.completion_percentage}% complete</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Sizing Assessment Section */}
            {sizingLoading ? (
              <div className="border-t border-white/5 pt-4 space-y-2">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Infrastructure Sizing</h3>
                <div className="flex items-center gap-2 text-slate-500 text-xs">
                  <div className="w-3 h-3 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
                  Loading sizing details...
                </div>
              </div>
            ) : sizingAssessment ? (
              <div className="border-t border-white/5 pt-4 space-y-3">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Infrastructure Sizing Responses
                </h3>
                <div className="bg-white/3 border border-white/5 rounded-xl p-3.5 space-y-3 text-xs max-h-[380px] overflow-y-auto">
                  <div className="space-y-2">
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Company Name</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.company_name || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Employees</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.employee_count || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Endpoints (PCs/Servers)</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.endpoints_count || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Kubernetes Nodes</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.worker_nodes_count || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Environment Type</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.environment_type || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Connection Preference</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.connection_type || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Log Retention</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.retention_period || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Daily Ingestion (GB)</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.daily_ingestion_volume || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Support Hours</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.support_hours || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Cognna EDR Required?</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.edr_required || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">DFIR Hours Requested</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.dfir_hours || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Log Discovery Required?</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.log_visibility_required || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Air-Gapped?</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.air_gapped || "—"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-500">Current SIEM / EDR</span>
                      <span className="text-slate-200 font-medium text-right">{sizingAssessment.current_siem_edr || "—"}</span>
                    </div>
                    <div className="pt-1.5">
                      <span className="text-slate-500 block mb-1">Agentless Integrations:</span>
                      <p className="text-slate-300 bg-white/2 border border-white/3 rounded p-2 font-mono text-[10px] leading-relaxed whitespace-pre-line">
                        {Array.isArray(sizingAssessment.integrations) && sizingAssessment.integrations.length > 0
                          ? sizingAssessment.integrations.join("\n")
                          : "None specified"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Assign journey form */}
            {isAdminOrOwner && (
              <div className="pt-2 space-y-3 border-t border-white/5">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Assign Journey</h3>

                {publishedJourneys.length === 0 ? (
                  <p className="text-xs text-slate-600">No published journeys available.</p>
                ) : (
                  <>
                    <select
                      value={assignJourneyId}
                      onChange={(e) => setAssignJourneyId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/8 text-sm text-white focus:outline-none focus:border-blue-500/40"
                    >
                      <option value="" disabled className="bg-[#0a0f1a]">Select a journey</option>
                      {publishedJourneys.map((j) => (
                        <option key={j.id} value={j.id} className="bg-[#0a0f1a]">{j.name}</option>
                      ))}
                    </select>

                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <label className="text-xs text-slate-500 mb-1 block">Sequence order</label>
                        <input
                          type="number"
                          min={1}
                          value={assignOrder}
                          onChange={(e) => setAssignOrder(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/8 text-sm text-white focus:outline-none focus:border-blue-500/40"
                        />
                      </div>
                      <div className="pt-5">
                        <button
                          onClick={assignJourney}
                          disabled={assigning || !assignJourneyId}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-all disabled:opacity-50"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {assigning ? "Assigning..." : "Assign"}
                        </button>
                      </div>
                    </div>

                    {assignError && (
                      <p className="text-xs text-red-400">{assignError}</p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
