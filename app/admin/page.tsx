"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Users, HelpCircle, Settings, CheckCircle, Clock, ArrowRight } from "lucide-react";

interface Lead {
  id: string;
  email: string;
  persona: string | null;
  industry: string | null;
  completed_at: string | null;
  created_at: string;
}

export default function AdminOverviewPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [questionCount, setQuestionCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/leads").then((r) => r.json()),
      fetch("/api/admin/questions").then((r) => r.json()),
    ]).then(([leadsData, qData]) => {
      setLeads(leadsData.leads || []);
      setQuestionCount((qData.questions || []).length);
      setLoading(false);
    });
  }, []);

  const verified = leads.filter((l) => l.completed_at).length;
  const recent = leads.slice(0, 6);

  const stats = [
    {
      label: "Total Leads",
      value: leads.length,
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      href: "/admin/leads",
    },
    {
      label: "Completed Onboarding",
      value: verified,
      icon: CheckCircle,
      color: "text-green-400",
      bg: "bg-green-500/10",
      href: "/admin/leads",
    },
    {
      label: "Questions Configured",
      value: questionCount,
      icon: HelpCircle,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
      href: "/admin/questions",
    },
  ];

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white tracking-tight">Overview</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your COGNNA sandbox configuration and leads.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-3 text-slate-500">
          <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
          Loading...
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            {stats.map(({ label, value, icon: Icon, color, bg, href }) => (
              <button
                key={label}
                onClick={() => router.push(href)}
                className="bg-white/3 border border-white/7 rounded-2xl p-5 text-left hover:border-white/12 transition-all group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-slate-500 font-medium">{label}</span>
                  <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                </div>
                <div className="text-3xl font-bold text-white mb-1">{value}</div>
                <div className={`text-xs font-medium ${color} flex items-center gap-1 group-hover:gap-2 transition-all`}>
                  View all <ArrowRight className="w-3 h-3" />
                </div>
              </button>
            ))}
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <button
              onClick={() => router.push("/admin/questions")}
              className="bg-white/3 border border-white/7 rounded-2xl p-5 text-left hover:border-blue-500/30 hover:bg-blue-500/5 transition-all group"
            >
              <HelpCircle className="w-5 h-5 text-blue-400 mb-3" />
              <h3 className="text-sm font-semibold text-white mb-1">Manage Questions</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Add, edit, and reorder onboarding questions and their answer options.
              </p>
              <div className="flex items-center gap-1 text-xs text-blue-400 mt-3 group-hover:gap-2 transition-all">
                Open <ArrowRight className="w-3 h-3" />
              </div>
            </button>

            <button
              onClick={() => router.push("/admin/config")}
              className="bg-white/3 border border-white/7 rounded-2xl p-5 text-left hover:border-purple-500/30 hover:bg-purple-500/5 transition-all group"
            >
              <Settings className="w-5 h-5 text-purple-400 mb-3" />
              <h3 className="text-sm font-semibold text-white mb-1">App Configuration</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Customize theme colors, user journey flow, dashboard tabs, and modal content.
              </p>
              <div className="flex items-center gap-1 text-xs text-purple-400 mt-3 group-hover:gap-2 transition-all">
                Open <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          </div>

          {/* Recent leads */}
          <div className="bg-white/3 border border-white/7 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <h2 className="text-sm font-semibold text-white">Recent Leads</h2>
              <button
                onClick={() => router.push("/admin/leads")}
                className="text-xs text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1"
              >
                View all <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {recent.length === 0 ? (
              <div className="px-5 py-8 text-center text-slate-600 text-sm">
                No leads yet. Share your sandbox link to start collecting.
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {recent.map((lead) => (
                  <div key={lead.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-xs text-slate-400 font-medium">
                      {lead.email[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-200 truncate">{lead.email}</p>
                      <p className="text-xs text-slate-600">
                        {lead.persona || "—"} · {lead.industry || "Not completed"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {lead.completed_at ? (
                        <span className="text-xs text-green-400 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Done
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
