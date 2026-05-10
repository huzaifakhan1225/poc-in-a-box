import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant, withTenantCookie } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { email } = await req.json();

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  try {
    await supabase.from("leads").upsert(
      { tenant_id: tenant.id, email: email.toLowerCase() },
      { onConflict: "tenant_id,email", ignoreDuplicates: true }
    );

    if (process.env.RESEND_API_KEY) {
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);
      const baseUrl = process.env.NEXT_PUBLIC_URL || "http://localhost:3000";
      const onboardingUrl = `${baseUrl}/onboarding?tenant=${encodeURIComponent(tenant.slug || tenant.id)}`;

      await resend.emails.send({
        from: "COGNNA <noreply@resend.cognna.co>",
        to: email,
        subject: "Welcome to COGNNA — Your Security Sandbox Is Ready",
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; background: #080c14; color: #f1f5f9; padding: 48px 40px; border-radius: 16px;">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 32px;">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style="color: #60a5fa;">
                <path d="M12 2L3 7v5c0 5.25 3.75 10.15 9 11.25C17.25 22.15 21 17.25 21 12V7L12 2z" fill="#60a5fa" opacity="0.9"/>
              </svg>
              <span style="font-size: 18px; font-weight: 700; letter-spacing: -0.025em;">COGNNA</span>
            </div>
            <h1 style="font-size: 24px; font-weight: 700; margin: 0 0 12px; color: #f1f5f9;">Your Security Sandbox Is Ready</h1>
            <p style="color: #94a3b8; line-height: 1.6; margin: 0 0 24px;">
              Complete your 60-second profile to unlock a fully personalized AI security operations environment tailored to your industry and role.
            </p>
            <a href="${onboardingUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 14px 28px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px;">
              Continue Setup →
            </a>
            <p style="color: #475569; font-size: 13px; margin-top: 32px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.08);">
              This link was sent because you signed up at cognna.com. No credit card required.
            </p>
          </div>
        `,
      });
    }

    return withTenantCookie(NextResponse.json({ success: true, tenant }), tenant);
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json({ error: "Failed to process signup" }, { status: 500 });
  }
}
