"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Shield,
  LayoutDashboard,
  HelpCircle,
  Settings,
  Users,
  LogOut,
  ChevronRight,
  ChevronDown,
  Building2,
  UserCog,
  ScrollText,
  Mail,
  Workflow,
  Map,
} from "lucide-react";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/questions", label: "Questions", icon: HelpCircle },
  { href: "/admin/config", label: "Configuration", icon: Settings },
  { href: "/admin/leads", label: "Leads", icon: Users },
  { href: "/admin/tenants", label: "Tenants", icon: Building2 },
  { href: "/admin/admins", label: "Admins", icon: UserCog },
];

const LOGS_SUB_NAV = [
  { href: "/admin/logs/email", label: "Email Logs", icon: Mail },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [logsOpen, setLogsOpen] = useState(pathname.startsWith("/admin/logs"));

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d?.role) setRole(d.role); });
  }, [pathname]);

  if (
    pathname === "/admin/login" ||
    pathname === "/admin/change-password" ||
    pathname === "/admin/forgot-password" ||
    pathname === "/admin/reset-password"
  ) return <>{children}</>;

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  };

  const isOwner = role === "owner";
  const isAdminOrOwner = role === "owner" || role === "admin";

  return (
    <div className="min-h-screen bg-[#080c14] flex">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-white/5 flex flex-col bg-[#0a0f1a]">
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-white/5">
          <Shield className="w-5 h-5 text-blue-400" />
          <div>
            <span className="font-bold text-sm text-white tracking-tight">COGNNA</span>
            <p className="text-xs text-slate-600 leading-none">Admin</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <button
                key={href}
                onClick={() => router.push(href)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                    : "text-slate-500 hover:text-slate-300 hover:bg-white/4"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
                {active && <ChevronRight className="w-3.5 h-3.5 ml-auto" />}
              </button>
            );
          })}

          {/* Journeys — admin/owner only */}
          {isAdminOrOwner && (() => {
            const active = pathname.startsWith("/admin/journeys");
            return (
              <button
                onClick={() => router.push("/admin/journeys")}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                    : "text-slate-500 hover:text-slate-300 hover:bg-white/4"
                }`}
              >
                <Map className="w-4 h-4 shrink-0" />
                Journeys
                {active && <ChevronRight className="w-3.5 h-3.5 ml-auto" />}
              </button>
            );
          })()}

          {/* Flow Builder — admin/owner only */}
          {isAdminOrOwner && (() => {
            const active = pathname.startsWith("/admin/flow-builder");
            return (
              <button
                onClick={() => router.push("/admin/flow-builder")}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                    : "text-slate-500 hover:text-slate-300 hover:bg-white/4"
                }`}
              >
                <Workflow className="w-4 h-4 shrink-0" />
                Flow Builder
                {active && <ChevronRight className="w-3.5 h-3.5 ml-auto" />}
              </button>
            );
          })()}

          {/* Logs section — owner only */}
          {isOwner && (
            <div>
              <button
                onClick={() => setLogsOpen((v) => !v)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  pathname.startsWith("/admin/logs")
                    ? "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                    : "text-slate-500 hover:text-slate-300 hover:bg-white/4"
                }`}
              >
                <ScrollText className="w-4 h-4 shrink-0" />
                Logs
                <span className="ml-auto">
                  {logsOpen
                    ? <ChevronDown className="w-3.5 h-3.5" />
                    : <ChevronRight className="w-3.5 h-3.5" />}
                </span>
              </button>

              {logsOpen && (
                <div className="mt-0.5 ml-3 pl-3 border-l border-white/8 space-y-0.5">
                  {LOGS_SUB_NAV.map(({ href, label, icon: Icon }) => {
                    const active = pathname === href;
                    return (
                      <button
                        key={href}
                        onClick={() => router.push(href)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                          active
                            ? "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                            : "text-slate-500 hover:text-slate-300 hover:bg-white/4"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        {label}
                        {active && <ChevronRight className="w-3 h-3 ml-auto" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        <div className="px-3 pb-5">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:text-slate-400 hover:bg-white/4 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
