"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Shield, Zap, ArrowRight, CheckCircle, Lock, Activity, FileCheck, Mail } from "lucide-react";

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

const RESEND_COOLDOWN = 60;

export default function HomePage() {
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  const tenantQuery = () => {
    if (typeof window === "undefined") return "";
    const tenant =
      new URLSearchParams(window.location.search).get("tenant") ||
      localStorage.getItem("cognna_tenant") ||
      "";
    return tenant ? `?tenant=${encodeURIComponent(tenant)}` : "";
  };

  const startResendTimer = useCallback(() => {
    setResendTimer(RESEND_COOLDOWN);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setResendTimer((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    if (step === "otp") {
      startResendTimer();
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [step, startResendTimer]);

  const handleEmailSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/send-otp${tenantQuery()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Something went wrong");
      }
      setOtp(["", "", "", "", "", ""]);
      setStep("otp");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((char, i) => { next[i] = char; });
    setOtp(next);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleOtpSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 6) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/verify-otp${tenantQuery()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Invalid code");
      }
      const data = await res.json();
      if (typeof window !== "undefined") {
        localStorage.setItem("cognna_email", email.trim());
        const tenant = new URLSearchParams(window.location.search).get("tenant");
        if (tenant) localStorage.setItem("cognna_tenant", tenant);
        // Restore profile from DB for returning users
        if (data.isReturning && data.profile) {
          localStorage.setItem("cognna_profile", JSON.stringify(data.profile));
        }
      }
      if (data.isReturning) {
        router.push(`/dashboard${tenantQuery()}`);
      } else {
        router.push(`/onboarding${tenantQuery()}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setError("");
    try {
      await fetch(`/api/send-otp${tenantQuery()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      startResendTimer();
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } catch {
      setError("Failed to resend code. Please try again.");
    }
  };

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
        <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full px-3 py-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
          Live Sandbox Active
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

        {/* Step: Email */}
        {step === "email" && (
          <form onSubmit={handleEmailSubmit} className="w-full max-w-md">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your work email"
                required
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-5 py-3.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500/60 focus:bg-white/7 transition-all text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed rounded-xl px-6 py-3.5 font-semibold text-sm text-white transition-all whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    Start Interactive Experience
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

            <div className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 mt-4">
              {SOCIAL_PROOF.map((item) => (
                <span key={item} className="flex items-center gap-1.5 text-xs text-slate-500">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  {item}
                </span>
              ))}
            </div>
          </form>
        )}

        {/* Step: OTP */}
        {step === "otp" && (
          <div className="w-full max-w-sm">
            <div className="bg-white/3 border border-white/8 rounded-2xl p-8">
              <div className="flex justify-center mb-5">
                <div className="w-12 h-12 rounded-xl bg-blue-500/15 flex items-center justify-center">
                  <Mail className="w-5 h-5 text-blue-400" />
                </div>
              </div>

              <h2 className="text-xl font-700 text-white font-bold mb-2">You&apos;re almost in</h2>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                Enter the 6-digit code we sent to{" "}
                <span className="text-slate-300 font-medium">{email}</span>
              </p>

              <form onSubmit={handleOtpSubmit}>
                <div className="flex gap-2 justify-center mb-4" onPaste={handleOtpPaste}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { otpRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="w-11 h-13 text-center text-xl font-bold bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/70 focus:bg-white/8 transition-all caret-transparent"
                      style={{ height: "52px" }}
                    />
                  ))}
                </div>

                {error && <p className="text-sm text-red-400 mb-4">{error}</p>}

                <button
                  type="submit"
                  disabled={loading || otp.join("").length < 6}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed rounded-xl px-6 py-3.5 font-semibold text-sm text-white transition-all mb-4"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Continue →"
                  )}
                </button>

                <p className="text-xs text-slate-500 text-center">
                  Didn&apos;t get the code?{" "}
                  {resendTimer > 0 ? (
                    <span className="text-slate-400">Resend in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResend}
                      className="text-blue-400 hover:text-blue-300 transition-colors underline underline-offset-2"
                    >
                      Resend code
                    </button>
                  )}
                </p>
              </form>
            </div>

            <button
              type="button"
              onClick={() => { setStep("email"); setError(""); }}
              className="mt-4 text-xs text-slate-600 hover:text-slate-400 transition-colors"
            >
              ← Use a different email
            </button>
          </div>
        )}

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
