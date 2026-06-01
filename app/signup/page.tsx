"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Shield, ArrowRight, CheckCircle, Mail, Lock,
  Server, Cloud, Globe, MessageSquare, CheckSquare, Key
} from "lucide-react";

const SOCIAL_PROOF = [
  "No setup required",
  "Personalized in 60 seconds",
  "No credit card needed",
];

const INTEGRATIONS = [
  { icon: Server, name: "AWS" },
  { icon: Cloud, name: "Azure" },
  { icon: Globe, name: "GCP" },
  { icon: Key, name: "Okta" },
  { icon: CheckSquare, name: "Jira" },
  { icon: MessageSquare, name: "Slack" },
];

const STATS = [
  { value: "60%", label: "MTTR Reduction" },
  { value: "654%", label: "Average ROI" },
  { value: "1700+", label: "Threats Mapped" },
];

const RESEND_COOLDOWN = 60;

export default function SignUpPage() {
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
        body: JSON.stringify({ email: email.trim(), flow: "signup" }),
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
        // Restore profile from DB if returning
        if (data.isReturning && data.profile) {
          localStorage.setItem("cognna_profile", JSON.stringify(data.profile));
        }
      }
      
      router.push(`/onboarding${tenantQuery()}`);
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
        body: JSON.stringify({ email: email.trim(), flow: "signup" }),
      });
      startResendTimer();
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } catch {
      setError("Failed to resend code. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-white flex overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 w-full min-h-screen">
        
        {/* Left Column: cognna.com Showcase */}
        <div className="hidden lg:flex lg:col-span-7 bg-[#0b101b] border-r border-white/5 flex-col justify-between p-12 relative overflow-hidden">
          {/* Glowing Backdrops */}
          <div className="absolute -top-40 -left-40 w-[600px] h-[400px] rounded-full bg-blue-500/10 blur-[120px] pointer-events-none" />
          <div className="absolute -bottom-40 -right-40 w-[500px] h-[300px] rounded-full bg-cyan-500/8 blur-[100px] pointer-events-none" />

          {/* Top Logo */}
          <Link href="/" className="relative z-10 flex items-center gap-2.5">
            <Shield className="w-5.5 h-5.5 text-blue-400" />
            <span className="font-bold text-xl tracking-tight text-white">COGNNA</span>
          </Link>

          {/* Value Propositions */}
          <div className="relative z-10 my-auto max-w-xl space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl font-bold tracking-tight text-white leading-tight">
                Supercharge Your SOC <br />
                <span className="bg-gradient-to-r from-blue-400 via-blue-300 to-cyan-400 bg-clip-text text-transparent">
                  with Agentic AI
                </span>
              </h1>
              <p className="text-slate-400 leading-relaxed text-sm">
                Experience the region's first agentic detection, investigation, and response platform. Test it in minutes.
              </p>
            </div>

            {/* Checkmarks list */}
            <div className="space-y-3">
              {[
                { title: "Auto-Discover Assets", desc: "Maps cloud, endpoint, and identity surfaces instantly." },
                { title: "Agentic Investigation", desc: "AI correlates threat events and traces attack chains." },
                { title: "Autonomous Remediation", desc: "Isolate ransomware and compromise vectors in under 5 min." },
                { title: "NCA & SAMA Mapping", desc: "Translate posture assessment into regulatory compliance scores." },
              ].map((item) => (
                <div key={item.title} className="flex gap-3 items-start">
                  <div className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle className="w-3.5 h-3.5 text-blue-400" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-white">{item.title}</h4>
                    <p className="text-slate-500 text-xs mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Testimonial Card */}
            <div className="bg-white/3 border border-white/6 rounded-2xl p-6 backdrop-blur-md relative">
              <div className="absolute -top-3 left-6 text-3xl text-blue-500/40 font-serif">“</div>
              <p className="text-slate-300 text-xs italic leading-relaxed pt-2">
                Cognna's active threat simulation has allowed our team to identify critical security gaps before they could be exploited. A game-changer for regional security.
              </p>
              <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center font-bold text-xs text-white shadow-md shadow-blue-500/20">
                  FA
                </div>
                <div>
                  <h5 className="text-xs font-semibold text-slate-200">Faisal Al-Otaibi</h5>
                  <p className="text-slate-500 text-xxs mt-0.5">Head of Cyber Defense</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom integrations & stats */}
          <div className="relative z-10 space-y-6 pt-6 border-t border-white/5">
            <div className="grid grid-cols-3 gap-4 text-center">
              {STATS.map((stat) => (
                <div key={stat.label}>
                  <div className="text-xl font-bold text-white tracking-tight">{stat.value}</div>
                  <div className="text-xxs text-slate-500 font-medium uppercase tracking-wider mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Integrations */}
            <div className="flex items-center justify-between gap-4">
              <span className="text-xxs text-slate-500 font-medium uppercase tracking-wider whitespace-nowrap">Integrates with</span>
              <div className="flex gap-2.5 overflow-hidden">
                {INTEGRATIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.name} className="flex items-center gap-1 bg-white/3 border border-white/5 rounded-lg px-2 py-1 shrink-0" title={item.name}>
                      <Icon className="w-3 h-3 text-slate-500" />
                      <span className="text-slate-500 text-xxs font-medium">{item.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sign-Up Form Card */}
        <div className="flex lg:col-span-5 flex-col justify-center items-center p-8 sm:p-12 bg-[#080c14] relative">
          {/* Glowing backdrops for mobile */}
          <div className="lg:hidden absolute -top-40 left-1/2 -translate-x-1/2 w-[350px] h-[350px] rounded-full bg-blue-500/8 blur-[100px] pointer-events-none" />

          {/* Mobile Logo Header */}
          <div className="lg:hidden flex flex-col items-center gap-3 mb-10 text-center">
            <div className="w-11 h-11 rounded-2xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center">
              <Shield className="w-5.5 h-5.5 text-blue-400" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">COGNNA</span>
          </div>

          <div className="w-full max-w-md">
            {step === "email" && (
              <div className="bg-white/3 border border-white/8 rounded-2xl p-8 shadow-xl backdrop-blur-md relative">
                <div className="flex justify-center mb-5">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/15 flex items-center justify-center">
                    <Lock className="w-5 h-5 text-blue-400" />
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-white text-center mb-2 tracking-tight">Let's get started</h2>
                <p className="text-sm text-slate-400 text-center mb-8 leading-relaxed">
                  Create your account to supercharge your SOC operations.
                </p>

                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 uppercase tracking-wider mb-2">Work Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-3.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/60 focus:bg-white/7 transition-all text-sm"
                    />
                  </div>

                  {error && <p className="text-sm text-red-400">{error}</p>}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed rounded-xl px-6 py-3.5 font-semibold text-sm text-white transition-all shadow-lg shadow-blue-600/15"
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        Continue with Email
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                <div className="flex flex-col items-center gap-4 mt-6 pt-6 border-t border-white/5 text-center">
                  <p className="text-xs text-slate-500">
                    Already have an account?{" "}
                    <Link href="/login" className="text-blue-400 hover:text-blue-300 transition-colors font-medium underline">
                      Sign In
                    </Link>
                  </p>
                </div>
              </div>
            )}

            {step === "otp" && (
              <div className="bg-white/3 border border-white/8 rounded-2xl p-8 shadow-xl backdrop-blur-md relative">
                <div className="flex justify-center mb-5">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/15 flex items-center justify-center">
                    <Mail className="w-5 h-5 text-blue-400" />
                  </div>
                </div>

                <h2 className="text-xl font-bold text-white mb-2 text-center">You&apos;re almost in</h2>
                <p className="text-sm text-slate-400 mb-6 leading-relaxed text-center">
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

                  {error && <p className="text-sm text-red-400 mb-4 text-center">{error}</p>}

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

                <button
                  type="button"
                  onClick={() => { setStep("email"); setError(""); }}
                  className="mt-6 text-xs text-slate-600 hover:text-slate-400 transition-colors block mx-auto"
                >
                  ← Use a different email
                </button>
              </div>
            )}

            {step === "email" && (
              <div className="flex flex-wrap justify-center gap-x-5 gap-y-2.5 mt-8">
                {SOCIAL_PROOF.map((item) => (
                  <span key={item} className="flex items-center gap-1.5 text-xs text-slate-500">
                    <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
