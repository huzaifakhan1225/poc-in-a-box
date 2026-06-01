"use client";

import React, { useEffect, useState } from "react";
import { Mail, CheckCircle, XCircle, ChevronDown, ChevronUp } from "lucide-react";

interface EmailLog {
  id: string;
  tenant_id: string;
  recipient_email: string;
  email_type: string;
  email_content: string | null;
  status: string;
  error_message: string | null;
  sent_at: string;
  tenants: { name: string; slug: string } | null;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function EmailTypeLabel({ type }: { type: string }) {
  const labels: Record<string, string> = {
    welcome: "Welcome",
    password_reset: "Password Reset",
    otp: "OTP Code",
    teammate_invite: "Teammate Invite",
  };

  const styleMap: Record<string, string> = {
    welcome: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    password_reset: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    otp: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    teammate_invite: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  };

  const styleClass = styleMap[type] || "bg-slate-500/10 text-slate-400 border-slate-500/20";

  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${styleClass}`}>
      {labels[type] ?? type}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "sent") {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-green-400">
        <CheckCircle className="w-3 h-3" /> Sent
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-xs font-medium text-red-400">
      <XCircle className="w-3 h-3" /> Failed
    </span>
  );
}

export default function EmailLogsPage() {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/logs/email")
      .then((r) => {
        if (r.status === 403) { setForbidden(true); return null; }
        return r.json();
      })
      .then((d) => {
        if (d) setLogs(d.logs || []);
        setLoading(false);
      });
  }, []);

  if (forbidden) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
          <XCircle className="w-6 h-6 text-red-400" />
        </div>
        <h2 className="text-lg font-semibold text-white mb-1">Access Denied</h2>
        <p className="text-sm text-slate-500">Email Logs are only accessible to Owner-level users.</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Email Logs</h1>
          <p className="text-sm text-slate-500 mt-1">All outbound admin emails triggered by the system.</p>
        </div>
        <span className="text-sm text-slate-500">{logs.length} total</span>
      </div>

      {loading ? (
        <div className="flex items-center gap-3 text-slate-500">
          <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
          Loading...
        </div>
      ) : (
        <div className="bg-white/3 border border-white/7 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-xs font-medium text-slate-500 px-5 py-3.5">Recipient</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Tenant</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Type</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Status</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Triggered At</th>
                <th className="text-right text-xs font-medium text-slate-500 px-5 py-3.5">Body</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-600 px-5 py-12">
                    No email logs yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <React.Fragment key={log.id}>
                    <tr className="hover:bg-white/2 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                          <span className="text-slate-200">{log.recipient_email}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-400">
                        {log.tenants?.name ?? <span className="text-slate-600">—</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <EmailTypeLabel type={log.email_type} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={log.status} />
                        {log.error_message && (
                          <p className="text-xs text-red-400/70 mt-0.5 max-w-xs truncate" title={log.error_message}>
                            {log.error_message}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{fmt(log.sent_at)}</td>
                      <td className="px-5 py-3.5 text-right">
                        {log.email_content && (
                          <button
                            onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                            className="flex items-center gap-1 text-xs text-slate-500 hover:text-blue-400 hover:bg-blue-500/10 border border-transparent hover:border-blue-500/20 px-2.5 py-1.5 rounded-lg transition-all ml-auto"
                          >
                            {expandedId === log.id ? (
                              <><ChevronUp className="w-3 h-3" /> Hide</>
                            ) : (
                              <><ChevronDown className="w-3 h-3" /> Preview</>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                    {expandedId === log.id && log.email_content && (
                      <tr key={`${log.id}-body`} className="bg-white/1">
                        <td colSpan={6} className="px-5 py-4">
                          <div className="bg-[#080c14] border border-white/8 rounded-xl overflow-hidden">
                            <div className="px-4 py-2 border-b border-white/5 flex items-center justify-between">
                              <span className="text-xs text-slate-500 font-medium">Email Preview</span>
                              <span className="text-xs text-slate-600">HTML</span>
                            </div>
                            <div className="p-4 max-h-96 overflow-auto">
                              <iframe
                                srcDoc={log.email_content}
                                className="w-full rounded-lg border-0"
                                style={{ height: "360px" }}
                                sandbox="allow-same-origin"
                                title="Email preview"
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
