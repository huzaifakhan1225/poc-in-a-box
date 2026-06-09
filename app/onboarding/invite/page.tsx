"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Mail, Key, Loader2, ArrowRight, CheckCircle, AlertTriangle } from "lucide-react";

function InviteLandingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inviteContext, setInviteContext] = useState<{
    companyName: string;
    invitedEmail: string;
    inviterEmail: string;
    caseId: string;
  } | null>(null);

  const [step, setStep] = useState<"email" | "otp">("email");
  const [emailInput, setEmailInput] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const tenantQuery = useCallback(() => {
    const tenant = searchParams.get("tenant") || localStorage.getItem("cognna_tenant") || "";
    return tenant ? `?tenant=${encodeURIComponent(tenant)}` : "";
  }, [searchParams]);

  // Validate token on mount
  useEffect(() => {
    if (!token) {
      setError("No invite token provided.");
      setLoading(false);
      return;
    }

    const t = searchParams.get("tenant") || "";
    fetch(`/api/onboarding/invite/${token}${t ? `?tenant=${t}` : ""}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          throw new Error(d.error || "Failed to validate invite.");
        }
        setInviteContext(d);
        setEmailInput(d.invitedEmail);
        setLoading(false);
      })
      .catch((err: any) => {
        setError(err.message || "Invalid or expired invite token.");
        setLoading(false);
      });
  }, [token, searchParams]);

  // Resend timer effect
  useEffect(() => {
    if (step === "otp") {
      setResendTimer(60);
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
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [step]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;

    if (emailInput.toLowerCase().trim() !== inviteContext?.invitedEmail.toLowerCase().trim()) {
      setError(`Please use your invited email address: ${inviteContext?.invitedEmail}`);
      return;
    }

    setError("");
    setOtpLoading(true);

    try {
      const res = await fetch(`/api/send-otp${tenantQuery()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to send verification code.");
      }
      setOtp(["", "", "", "", "", ""]);
      setStep("otp");
    } catch (err: any) {
      setError(err.message || "Failed to send code. Please try again.");
    } finally {
      setOtpLoading(false);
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

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 6) return;

    setError("");
    setOtpLoading(true);

    try {
      const t = searchParams.get("tenant") || "";
      const res = await fetch(`/api/onboarding/invite/${token}/accept${t ? `?tenant=${t}` : ""}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput.trim(), code }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invalid verification code.");
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("cognna_email", emailInput.trim());
      }

      // Redirect teammate to the main journey starting at Connect Assets
      const params = new URLSearchParams();
      if (t) params.set("tenant", t);
      params.set("startStage", "1");
      router.push(`/onboarding?${params.toString()}`);
    } catch (err: any) {
      setError(err.message || "Failed to verify code. Please try again.");
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setError("");
    try {
      await fetch(`/api/send-otp${tenantQuery()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput.trim() }),
      });
      setResendTimer(60);
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } catch {
      setError("Failed to resend code. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col overflow-hidden text-white">
      {/* Ambient background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute top-1/2 -right-20 w-[400px] h-[400px] rounded-full bg-cyan-500/6 blur-[100px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-blue-400" />
          <span className="font-bold text-lg tracking-tight">COGNNA</span>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="w-full max-w-md">
          {error && (
            <div className="mb-6 flex gap-3 p-4 rounded-xl border bg-red-500/8 border-red-500/20 text-red-300 text-sm text-left">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {inviteContext ? (
            <div className="bg-white/3 border border-white/8 rounded-2xl p-8 shadow-2xl relative backdrop-blur-md">
              <div className="flex justify-center mb-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-blue-400" />
                </div>
              </div>

              <h2 className="text-xl font-bold mb-2 tracking-tight">Technical Onboarding Invitation</h2>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                You have been invited by <span className="text-slate-200 font-semibold">{inviteContext.inviterEmail}</span> to complete the technical onboarding parameters for <span className="text-blue-400 font-semibold">{inviteContext.companyName}</span>.
              </p>

              {step === "email" ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div className="text-left">
                    <label className="text-xs font-semibold text-slate-400 block mb-1">Verify Your Email Address</label>
                    <input
                      type="email"
                      disabled
                      value={emailInput}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/8 text-slate-400 text-sm cursor-not-allowed"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={otpLoading}
                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-3.5 font-semibold text-sm transition-all cursor-pointer"
                  >
                    {otpLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Verify Email via OTP
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div className="flex justify-center mb-1">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                      <Mail className="w-4.5 h-4.5 text-blue-400" />
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    We sent a 6-digit verification code to <span className="text-slate-300 font-medium">{emailInput}</span>. It expires in 10 minutes.
                  </p>

                  <div className="flex gap-2 justify-center mb-2" onPaste={handleOtpPaste}>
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
                        className="w-11 h-12 text-center text-lg font-bold bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500/70 focus:bg-white/8 transition-all caret-transparent"
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={otpLoading || otp.join("").length < 6}
                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-3.5 font-semibold text-sm transition-all cursor-pointer"
                  >
                    {otpLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Access Technical Onboarding →"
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
                        className="text-blue-400 hover:text-blue-300 transition-colors underline underline-offset-2 cursor-pointer"
                      >
                        Resend code
                      </button>
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={() => { setStep("email"); setError(""); }}
                    className="text-xs text-slate-600 hover:text-slate-400 transition-colors cursor-pointer"
                  >
                    ← Back to verification choice
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="bg-white/3 border border-white/8 rounded-2xl p-8 shadow-2xl backdrop-blur-md">
              <div className="flex justify-center mb-6">
                <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-400" />
                </div>
              </div>
              <h2 className="text-lg font-bold text-white mb-2">Invalid Invite</h2>
              <p className="text-sm text-slate-400 leading-relaxed mb-6">
                This invite token is invalid, revoked, or has expired. Please ask the sponsor to generate a new invitation link.
              </p>
              <button
                onClick={() => router.replace("/")}
                className="px-6 py-2.5 bg-white/5 border border-white/10 hover:bg-white/8 text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-6 text-xs text-slate-600 border-t border-white/5">
        © {new Date().getFullYear()} COGNNA · Secure Partner Portal
      </footer>
    </div>
  );
}

export default function InvitePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    }>
      <InviteLandingPage />
    </Suspense>
  );
}
