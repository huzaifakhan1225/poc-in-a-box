import { NextRequest, NextResponse } from "next/server";
import { setOTP } from "@/lib/otp-store";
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

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  setOTP(email, code, tenant.id);

  const emailHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; background: #080c14; color: #f1f5f9; padding: 48px 40px; border-radius: 16px;">
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 40px;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L3 7v5c0 5.25 3.75 10.15 9 11.25C17.25 22.15 21 17.25 21 12V7L12 2z" fill="#60a5fa"/>
        </svg>
        <span style="font-size: 17px; font-weight: 700; letter-spacing: -0.02em;">COGNNA</span>
      </div>

      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 8px; color: #f1f5f9;">Your verification code</h1>
      <p style="color: #94a3b8; line-height: 1.6; margin: 0 0 32px; font-size: 15px;">
        Enter this code to access your COGNNA security sandbox. It expires in 10 minutes.
      </p>

      <div style="background: #0f172a; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 28px; text-align: center; margin-bottom: 32px;">
        <span style="font-size: 42px; font-weight: 800; letter-spacing: 12px; color: #60a5fa; font-variant-numeric: tabular-nums;">${code}</span>
      </div>

      <p style="color: #475569; font-size: 13px; margin: 0; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.06);">
        If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `;

  await supabase.from("leads").upsert(
    {
      tenant_id: tenant.id,
      email: email.toLowerCase(),
      otp_sent_at: new Date().toISOString(),
      email_content: emailHtml,
    },
    { onConflict: "tenant_id,email", ignoreDuplicates: false }
  );

  if (process.env.RESEND_API_KEY) {
    try {
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);

      const { error } = await resend.emails.send({
        from: "COGNNA <noreply@resend.cognna.co>",
        to: email,
        subject: `${code} is your COGNNA verification code`,
        html: emailHtml,
      });

      if (error) {
        console.error("[Resend error]", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } catch (err) {
      console.error("[Resend exception]", err);
      return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
    }
  } else {
    console.log(`[OTP] Code for ${email}: ${code}`);
  }

  return withTenantCookie(NextResponse.json({ success: true, tenant }), tenant);
}
