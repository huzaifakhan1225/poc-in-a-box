"use client";

import { useEffect, useRef, useState } from "react";
import { UserCog, Plus, X, Trash2, ShieldCheck, ChevronDown, Search } from "lucide-react";

interface Admin {
  id: string;
  email: string;
  role_type: string;
  created_at: string;
}

const ROLE_BADGE: Record<string, string> = {
  owner:            "bg-red-500/10 text-red-400 border border-red-500/20",
  admin:            "bg-orange-500/10 text-orange-400 border border-orange-500/20",
  security_manager: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
  analyst:          "bg-blue-500/10 text-blue-400 border border-blue-500/20",
  viewer:           "bg-slate-500/10 text-slate-400 border border-slate-500/20",
};

const ROLES = ["viewer", "analyst", "security_manager", "admin", "owner"];

const COUNTRY_CODES = [
  { code: "+966", flag: "🇸🇦", name: "Saudi Arabia" },
  { code: "+971", flag: "🇦🇪", name: "United Arab Emirates" },
  { code: "+973", flag: "🇧🇭", name: "Bahrain" },
  { code: "+965", flag: "🇰🇼", name: "Kuwait" },
  { code: "+968", flag: "🇴🇲", name: "Oman" },
  { code: "+974", flag: "🇶🇦", name: "Qatar" },
  { code: "+962", flag: "🇯🇴", name: "Jordan" },
  { code: "+20",  flag: "🇪🇬", name: "Egypt" },
  { code: "+1",   flag: "🇺🇸", name: "United States" },
  { code: "+44",  flag: "🇬🇧", name: "United Kingdom" },
  { code: "+49",  flag: "🇩🇪", name: "Germany" },
  { code: "+33",  flag: "🇫🇷", name: "France" },
  { code: "+39",  flag: "🇮🇹", name: "Italy" },
  { code: "+34",  flag: "🇪🇸", name: "Spain" },
  { code: "+31",  flag: "🇳🇱", name: "Netherlands" },
  { code: "+46",  flag: "🇸🇪", name: "Sweden" },
  { code: "+47",  flag: "🇳🇴", name: "Norway" },
  { code: "+45",  flag: "🇩🇰", name: "Denmark" },
  { code: "+358", flag: "🇫🇮", name: "Finland" },
  { code: "+41",  flag: "🇨🇭", name: "Switzerland" },
  { code: "+43",  flag: "🇦🇹", name: "Austria" },
  { code: "+32",  flag: "🇧🇪", name: "Belgium" },
  { code: "+48",  flag: "🇵🇱", name: "Poland" },
  { code: "+7",   flag: "🇷🇺", name: "Russia" },
  { code: "+90",  flag: "🇹🇷", name: "Turkey" },
  { code: "+91",  flag: "🇮🇳", name: "India" },
  { code: "+92",  flag: "🇵🇰", name: "Pakistan" },
  { code: "+880", flag: "🇧🇩", name: "Bangladesh" },
  { code: "+94",  flag: "🇱🇰", name: "Sri Lanka" },
  { code: "+60",  flag: "🇲🇾", name: "Malaysia" },
  { code: "+65",  flag: "🇸🇬", name: "Singapore" },
  { code: "+62",  flag: "🇮🇩", name: "Indonesia" },
  { code: "+63",  flag: "🇵🇭", name: "Philippines" },
  { code: "+66",  flag: "🇹🇭", name: "Thailand" },
  { code: "+84",  flag: "🇻🇳", name: "Vietnam" },
  { code: "+86",  flag: "🇨🇳", name: "China" },
  { code: "+81",  flag: "🇯🇵", name: "Japan" },
  { code: "+82",  flag: "🇰🇷", name: "South Korea" },
  { code: "+61",  flag: "🇦🇺", name: "Australia" },
  { code: "+64",  flag: "🇳🇿", name: "New Zealand" },
  { code: "+55",  flag: "🇧🇷", name: "Brazil" },
  { code: "+54",  flag: "🇦🇷", name: "Argentina" },
  { code: "+52",  flag: "🇲🇽", name: "Mexico" },
  { code: "+57",  flag: "🇨🇴", name: "Colombia" },
  { code: "+56",  flag: "🇨🇱", name: "Chile" },
  { code: "+27",  flag: "🇿🇦", name: "South Africa" },
  { code: "+234", flag: "🇳🇬", name: "Nigeria" },
  { code: "+254", flag: "🇰🇪", name: "Kenya" },
  { code: "+212", flag: "🇲🇦", name: "Morocco" },
  { code: "+213", flag: "🇩🇿", name: "Algeria" },
  { code: "+216", flag: "🇹🇳", name: "Tunisia" },
];

function CountryCodeSelect({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = COUNTRY_CODES.find((c) => c.code === value) ?? COUNTRY_CODES[0];
  const filtered = COUNTRY_CODES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.includes(search)
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) { setSearch(""); setTimeout(() => searchRef.current?.focus(), 50); }
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/40 hover:border-white/20 transition-all h-full"
      >
        <span>{selected.flag}</span>
        <span className="text-slate-300">{selected.code}</span>
        <ChevronDown className="w-3 h-3 text-slate-500" />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 w-64 bg-[#0f1623] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
          {/* Search */}
          <div className="p-2 border-b border-white/8">
            <div className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country..."
                className="bg-transparent text-sm text-white placeholder:text-slate-600 focus:outline-none w-full"
              />
            </div>
          </div>

          {/* List */}
          <div className="overflow-y-auto max-h-52">
            {filtered.length === 0 ? (
              <p className="text-xs text-slate-600 text-center py-4">No results</p>
            ) : (
              filtered.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => { onChange(c.code); setOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-white/5 transition-colors text-left ${
                    c.code === value ? "bg-blue-500/10 text-blue-400" : "text-slate-300"
                  }`}
                >
                  <span className="text-base leading-none">{c.flag}</span>
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-xs text-slate-500 shrink-0">{c.code}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ email: "", phone: "", role_type: "viewer" });
  const [countryCode, setCountryCode] = useState("+966");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [deleting, setDeleting] = useState<Record<string, boolean>>({});
  const [updating, setUpdating] = useState<Record<string, boolean>>({});
  const [myId, setMyId] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) { setMyId(d.sub); setIsOwner(d.role === "owner"); } });
    fetch("/api/admin/admins")
      .then((r) => r.json())
      .then((d) => {
        setAdmins(d.admins || []);
        setLoading(false);
      });
  }, []);

  async function createAdmin() {
    if (!newAdmin.email.trim()) {
      setCreateError("Email is required");
      return;
    }
    setCreating(true);
    setCreateError("");
    const phone = newAdmin.phone.trim() ? `${countryCode} ${newAdmin.phone.trim()}` : "";
    const res = await fetch("/api/admin/admins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newAdmin, phone }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCreateError(data.error || "Failed to create admin");
    } else {
      setAdmins((prev) => [...prev, data.admin]);
      setNewAdmin({ email: "", phone: "", role_type: "viewer" });
      setCountryCode("+966");
      setShowCreate(false);
    }
    setCreating(false);
  }

  async function deleteAdmin(id: string) {
    if (!confirm("Delete this admin account?")) return;
    setDeleting((p) => ({ ...p, [id]: true }));
    await fetch(`/api/admin/admins/${id}`, { method: "DELETE" });
    setAdmins((prev) => prev.filter((a) => a.id !== id));
    setDeleting((p) => ({ ...p, [id]: false }));
  }

  async function updateRole(id: string, role_type: string) {
    setUpdating((p) => ({ ...p, [id]: true }));
    const res = await fetch(`/api/admin/admins/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role_type }),
    });
    if (res.ok) {
      const data = await res.json();
      setAdmins((prev) => prev.map((a) => a.id === id ? data.admin : a));
    }
    setUpdating((p) => ({ ...p, [id]: false }));
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Admins</h1>
          <p className="text-sm text-slate-500 mt-1">Manage admin accounts and role assignments for this tenant.</p>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="flex items-center gap-2 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/20 text-blue-400 text-sm font-medium px-4 py-2 rounded-xl transition-all"
        >
          {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showCreate ? "Cancel" : "New Admin"}
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="bg-white/3 border border-white/7 rounded-2xl p-5 mb-5">
          <h3 className="text-sm font-semibold text-white mb-4">Create Admin</h3>
          <div className="flex gap-3 flex-wrap">
            <input
              type="email"
              value={newAdmin.email}
              onChange={(e) => setNewAdmin((p) => ({ ...p, email: e.target.value }))}
              placeholder="Email address"
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/40 w-52"
            />
            <CountryCodeSelect value={countryCode} onChange={setCountryCode} />
            <input
              type="tel"
              value={newAdmin.phone}
              onChange={(e) => setNewAdmin((p) => ({ ...p, phone: e.target.value }))}
              placeholder="Phone number"
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/40 w-36"
            />
            <select
              value={newAdmin.role_type}
              onChange={(e) => setNewAdmin((p) => ({ ...p, role_type: e.target.value }))}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/40"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <button
              onClick={createAdmin}
              disabled={creating}
              className="bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-xl transition-all"
            >
              {creating ? "Creating..." : "Create"}
            </button>
          </div>
          {createError && <p className="text-red-400 text-xs mt-3">{createError}</p>}

          {/* Role reference */}
          <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-5 gap-2">
            {[
              { role: "viewer", desc: "Read-only access" },
              { role: "analyst", desc: "View + export data" },
              { role: "security_manager", desc: "Manage security config" },
              { role: "admin", desc: "Full config access" },
              { role: "owner", desc: "Full access + manage admins" },
            ].map(({ role, desc }) => (
              <div key={role} className="text-center">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ROLE_BADGE[role]}`}>{role}</span>
                <p className="text-xs text-slate-600 mt-1 leading-snug">{desc}</p>
              </div>
            ))}
          </div>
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
                <th className="text-left text-xs font-medium text-slate-500 px-5 py-3.5">Email</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Role</th>
                <th className="text-left text-xs font-medium text-slate-500 px-4 py-3.5">Created</th>
                <th className="text-right text-xs font-medium text-slate-500 px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {admins.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-slate-600 px-5 py-12">No admins found.</td>
                </tr>
              ) : (
                admins.map((a) => (
                  <tr key={a.id} className="hover:bg-white/2 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
                          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                        <span className="text-slate-200">{a.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {isOwner && a.id !== myId ? (
                        <select
                          value={a.role_type}
                          disabled={updating[a.id]}
                          onChange={(e) => updateRole(a.id, e.target.value)}
                          className={`text-xs font-medium px-2 py-0.5 rounded-full border bg-transparent focus:outline-none cursor-pointer disabled:opacity-50 ${ROLE_BADGE[a.role_type] || ROLE_BADGE.viewer}`}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r} className="bg-[#0f1623] text-slate-200">{r}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ROLE_BADGE[a.role_type] || ROLE_BADGE.viewer}`}>
                          {a.role_type}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{fmt(a.created_at)}</td>
                    <td className="px-5 py-3.5 text-right">
                      {a.role_type !== "owner" && (
                        <button
                          onClick={() => deleteAdmin(a.id)}
                          disabled={deleting[a.id]}
                          className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-50 ml-auto"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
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
  );
}
