"use client";

import Link from "next/link";
import { Shield, Zap, ArrowRight, CheckCircle, Activity, FileCheck, Lock } from "lucide-react";

const FEATURES = [
  { icon: Activity, label: "AI Threat Correlation" },
  { icon: FileCheck, label: "NCA / SAMA Compliance" },
  { icon: Zap, label: "SOC Automation" },
  { icon: Lock, label: "Executive Reporting" },
];

const SOCIAL_PROOF = [
  "No setup required",
  "Personalized in 60 seconds",
  "No credit card needed",
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col overflow-hidden">
      {/* Ambient background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute top-1/2 -right-20 w-[400px] h-[400px] rounded-full bg-cyan-500/6 blur-[100px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-blue-400" />
          <span className="font-bold text-lg tracking-tight text-white">COGNNA</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className="text-xs font-semibold text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full px-4 py-2 hover:bg-blue-500/20 transition-all"
          >
            Sign Up
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-4 py-1.5 text-blue-400 text-sm font-medium mb-8">
          <Zap className="w-3.5 h-3.5" />
          Interactive Sandbox · No Setup Required
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight max-w-3xl mb-6 text-white">
          Experience AI-Powered{" "}
          <span className="bg-gradient-to-r from-blue-400 via-blue-300 to-cyan-400 bg-clip-text text-transparent">
            Security Operations
          </span>{" "}
          Instantly.
        </h1>

        <p className="text-lg sm:text-xl text-slate-400 max-w-xl mb-10 leading-relaxed">
          Explore threats, compliance gaps, and executive insights in a personalized
          demo environment built around your industry and role.
        </p>

        {/* CTA Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center w-full max-w-md">
          <Link
            href="/signup"
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] rounded-xl px-8 py-4 font-semibold text-sm text-white transition-all whitespace-nowrap shadow-lg shadow-blue-600/15"
          >
            Start Free Trial / Sign Up
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 active:scale-[0.98] border border-white/10 rounded-xl px-8 py-4 font-semibold text-sm text-slate-200 transition-all whitespace-nowrap"
          >
            Access Sandbox / Sign In
          </Link>
        </div>

        {/* Social Proof */}
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 mt-8">
          {SOCIAL_PROOF.map((item) => (
            <span key={item} className="flex items-center gap-1.5 text-xs text-slate-500">
              <CheckCircle className="w-3.5 h-3.5 text-green-500" />
              {item}
            </span>
          ))}
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-16 max-w-2xl w-full">
          {FEATURES.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-2.5 bg-white/3 border border-white/7 rounded-2xl p-5 hover:border-blue-500/30 hover:bg-white/5 transition-all"
            >
              <div className="w-9 h-9 rounded-lg bg-blue-500/15 flex items-center justify-center">
                <Icon className="w-4.5 h-4.5 text-blue-400" />
              </div>
              <span className="text-xs text-slate-400 font-medium text-center leading-tight">{label}</span>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-6 text-xs text-slate-600 border-t border-white/5">
        © {new Date().getFullYear()} COGNNA · AI-Powered Security Operations for the Region
      </footer>
    </div>
  );
}
