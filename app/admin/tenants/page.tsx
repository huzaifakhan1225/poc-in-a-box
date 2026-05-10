"use client";

import React, { useEffect, useState } from "react";
import { Building2, Plus, X, Trash2, Link, Unlink, ChevronDown, ChevronUp } from "lucide-react";

interface Tenant {
  id: string;
  slug: string;
  name: string;
  type: "direct" | "agency" | "partner";
  parent_tenant_id: string | null;
  created_at: string;
}

interface AccessEntry {
  target: { id: string; slug: string; name: string; type: string };
  granted_at: string;
}

const TYPE_BADGE: Record<string, string> = {
  direct:  "bg-blue-500/10 text-blue-400 border border-blue-500/20",
  agency:  "bg-purple-500/10 text-purple-400 border border-purple-500/20",
  partner: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
};

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [ownTenantId, setOwnTenantId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newTenant, setNewTenant] = useState({ slug: "", name: "", type: "direct" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [deleting, setDeleting] = useState<Record<string, boolean>>({});

  // Partner access panel state
  const [expandedPartner, setExpandedPartner] = useState<string | null>(null);
  const [accessMap, setAccessMap] = useState<Record<string, AccessEntry[]>>({});
  const [loadingAccess, setLoadingAccess] = useState<Record<string, boolean>>({});
  const [grantTarget, setGrantTarget] = useState<Record<string, string>>({});
  const [granting, setGranting] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/admin/tenants")
      .then((r) => r.json())
      .then((d) => {
        setTenants(d.tenants || []);
        setOwnTenantId(d.ownTenantId || "");
        setLoading(false);
      });
  }, []);

  async function createTenant() {
    if (!newTenant.slug.trim() || !newTenant.name.trim()) {
      setCreateError("Slug and name are required");
      return;
    }
    setCreating(true);
    setCreateError("");
    const res = await fetch("/api/admin/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTenant),
    });
    const data = await res.json();
    if (!res.ok) {
      setCreateError(data.error || "Failed to create tenant");
    } else {
      setTenants((prev) => [...prev, data.tenant]);
      setNewTenant({ slug: "", name: "", type: "direct" });
      setShowCreate(false);
    }
    setCreating(false);
  }

  async function deleteTenant(id: string) {
    if (!confirm("Delete this tenant? This will remove all associated data.")) return;
    setDeleting((p) => ({ ...p, [id]: true }));
    await fetch(`/api/admin/tenants/${id}`, { method: "DELETE" });
    setTenants((prev) => prev.filter((t) => t.id !== id));
    setDeleting((p) => ({ ...p, [id]: false }));
  }

  async function loadAccess(partnerId: string) {
    if (accessMap[partnerId]) return;
    setLoadingAccess((p) => ({ ...p, [partnerId]: true }));
    const res = await fetch(`/api/admin/tenants/${partnerId}/access`);
    const data = await res.json();
    setAccessMap((p) => ({ ...p, [partnerId]: data.access || [] }));
    setLoadingAccess((p) => ({ ...p, [partnerId]: false }));
  }

  function togglePartner(id: string) {
    if (expandedPartner === id) {
      setExpandedPartner(null);
    } else {
      setExpandedPartner(id);
      loadAccess(id);
    }
  }

  async function grantAccess(partnerId: string) {
    const targetId = grantTarget[partnerId];
    if (!targetId) return;
    setGranting((p) => ({ ...p, [partnerId]: true }));
    const res = await fetch(`/api/admin/tenants/${partnerId}/access`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetTenantId: targetId }),
    });
    if (res.ok) {
      const target = tenants.find((t) => t.id === targetId);
      if (target) {
        setAccessMap((p) => ({
          ...p,
          [partnerId]: [
            ...(p[partnerId] || []),
            { target: { id: target.id, slug: target.slug, name: target.name, type: target.type }, granted_at: new Date().toISOString() },
          ],
        }));
      }
      setGrantTarget((p) => ({ ...p, [partnerId]: "" }));
    }
    setGranting((p) => ({ ...p, [partnerId]: false }));
  }

  async function revokeAccess(partnerId: string, targetId: string) {
    await fetch(`/api/admin/tenants/${partnerId}/access`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetTenantId: targetId }),
    });
    setAccessMap((p) => ({
      ...p,
      [partnerId]: (p[partnerId] || []).filter((a) => a.target.id !== targetId),
    }));
  }

  // Tenants available to grant partner access to (non-partner, not themselves)
  function grantableFor(partnerId: string) {
    const existing = new Set((accessMap[partnerId] || []).map((a) => a.target.id));
    return tenants.filter((t) => t.id !== partnerId && t.type !== "partner" && !existing.has(t.id));
  }

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Tenants</h1>
          <p className="text-sm text-slate-500 mt-1">Manage tenants, types, and partner access grants.</p>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="flex items-center gap-2 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/20 text-blue-400 text-sm font-medium px-4 py-2 rounded-xl transition-all"
        >
          {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showCreate ? "Cancel" : "New Tenant"}
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="bg-white/3 border border-white/7 rounded-2xl p-5 mb-5">
          <h3 className="text-sm font-semibold text-white mb-4">Create Tenant</h3>
          <div className="flex gap-3 flex-wrap">
            <input
              value={newTenant.slug}
              onChange={(e) => setNewTenant((p) => ({ ...p, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") }))}
              placeholder="slug (e.g. acme-corp)"
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/40 w-48"
            />
            <input
              value={newTenant.name}
              onChange={(e) => setNewTenant((p) => ({ ...p, name: e.target.value }))}
              placeholder="Display name"
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/40 w-48"
            />
            <select
              value={newTenant.type}
              onChange={(e) => setNewTenant((p) => ({ ...p, type: e.target.value }))}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/40"
            >
              <option value="direct">Direct customer</option>
              <option value="agency">Agency</option>
              <option value="partner">Partner</option>
            </select>
            <button
              onClick={createTenant}
              disabled={creating}
              className="bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-xl transition-all"
            >
              {creating ? "Creating..." : "Create"}
            </button>
          </div>
          {createError && <p className="text-red-400 text-xs mt-3">{createError}</p>}
        </div>
      )}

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
                <th className="text-left text-xs font-medium text-slate-500 px-5 py-3.5">Name</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Slug</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Type</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Created</th>
                <th className="text-right text-xs font-medium text-slate-500 px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tenants.map((t) => (
                <React.Fragment key={t.id}>
                  <tr className="hover:bg-white/2 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                        <span className="text-slate-200 font-medium">{t.name}</span>
                        {t.id === ownTenantId && (
                          <span className="text-xs text-slate-600 bg-white/5 px-2 py-0.5 rounded-full">own</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 font-mono text-xs">{t.slug}</td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_BADGE[t.type] || TYPE_BADGE.direct}`}>
                        {t.type}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{fmt(t.created_at)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {t.type === "partner" && (
                          <button
                            onClick={() => togglePartner(t.id)}
                            className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/20 px-2.5 py-1.5 rounded-lg transition-all"
                          >
                            <Link className="w-3 h-3" />
                            Access
                            {expandedPartner === t.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        )}
                        {t.id !== ownTenantId && (
                          <button
                            onClick={() => deleteTenant(t.id)}
                            disabled={deleting[t.id]}
                            className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-50"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* Partner access panel */}
                  {t.type === "partner" && expandedPartner === t.id && (
                    <tr>
                      <td colSpan={5} className="bg-amber-500/5 border-b border-amber-500/10 px-5 py-4">
                        <div className="max-w-xl">
                          <p className="text-xs font-semibold text-amber-400 mb-3 flex items-center gap-1.5">
                            <Link className="w-3 h-3" /> {t.name} can demo
                          </p>

                          {loadingAccess[t.id] ? (
                            <p className="text-xs text-slate-600">Loading...</p>
                          ) : (accessMap[t.id] || []).length === 0 ? (
                            <p className="text-xs text-slate-600 mb-3">No tenants granted yet.</p>
                          ) : (
                            <div className="space-y-1.5 mb-3">
                              {(accessMap[t.id] || []).map((a) => (
                                <div key={a.target.id} className="flex items-center justify-between bg-white/3 border border-white/7 rounded-xl px-3 py-2">
                                  <div>
                                    <span className="text-sm text-slate-200">{a.target.name}</span>
                                    <span className="text-xs text-slate-600 ml-2 font-mono">{a.target.slug}</span>
                                  </div>
                                  <button
                                    onClick={() => revokeAccess(t.id, a.target.id)}
                                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-400 transition-colors"
                                  >
                                    <Unlink className="w-3 h-3" /> Revoke
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Grant access */}
                          <div className="flex items-center gap-2">
                            <select
                              value={grantTarget[t.id] || ""}
                              onChange={(e) => setGrantTarget((p) => ({ ...p, [t.id]: e.target.value }))}
                              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/40 flex-1"
                            >
                              <option value="">Select tenant to grant access…</option>
                              {grantableFor(t.id).map((gt) => (
                                <option key={gt.id} value={gt.id}>{gt.name} ({gt.slug})</option>
                              ))}
                            </select>
                            <button
                              onClick={() => grantAccess(t.id)}
                              disabled={!grantTarget[t.id] || granting[t.id]}
                              className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 px-3 py-2 rounded-xl disabled:opacity-40 transition-all"
                            >
                              <Link className="w-3 h-3" />
                              {granting[t.id] ? "Granting..." : "Grant"}
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
