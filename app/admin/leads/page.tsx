"use client";

import { useEffect, useState } from "react";
import { CheckCircle, Clock, Search } from "lucide-react";

interface Lead {
  id: string;
  email: string;
  persona: string | null;
  industry: string | null;
  company_size: string | null;
  main_challenge: string | null;
  otp_verified_at: string | null;
  completed_at: string | null;
  created_at: string;
}

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/leads")
      .then((r) => r.json())
      .then((d) => {
        setLeads(d.leads || []);
        setLoading(false);
      });
  }, []);

  const filtered = leads.filter(
    (l) =>
      l.email.toLowerCase().includes(search.toLowerCase()) ||
      (l.persona || "").toLowerCase().includes(search.toLowerCase()) ||
      (l.industry || "").toLowerCase().includes(search.toLowerCase())
  );

  const completed = leads.filter((l) => l.completed_at).length;
  const verified = leads.filter((l) => l.otp_verified_at).length;

  return (
    <div className="p-8">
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

        {/* Search */}
        <div className="relative mb-5">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email, persona, or industry..."
            className="w-full max-w-md bg-white/3 border border-white/7 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/30 text-sm"
          />
        </div>

        {loading ? (
          <div className="flex items-center gap-3 text-slate-500">
            <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
            Loading leads...
          </div>
        ) : (
          <div className="bg-white/3 border border-white/7 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left text-xs font-medium text-slate-500 px-5 py-3.5">Email</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Persona</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Industry</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Company Size</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Challenge</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Status</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-slate-600 px-5 py-12">
                      {search ? "No leads match your search." : "No leads yet."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((lead) => (
                    <tr key={lead.id} className="hover:bg-white/2 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-xs text-slate-400 font-medium shrink-0">
                            {lead.email[0].toUpperCase()}
                          </div>
                          <span className="text-slate-200 text-sm">{lead.email}</span>
                        </div>
                      </td>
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
                      <td className="px-4 py-3.5 text-xs text-slate-600">{fmt(lead.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
