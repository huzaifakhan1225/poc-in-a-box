import { NextRequest, NextResponse } from "next/server";
import { setOTP } from "@/lib/otp-store";
import { supabase } from "@/lib/supabase";
import { requireTenant, withTenantCookie } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { email, phone, flow } = await req.json();
  const normalizedEmail = String(email ?? "").toLowerCase().trim();
  const normalizedPhone = String(phone ?? "").trim();

  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  // Enforce flow checks
  if (flow === "signup") {
    if (!normalizedPhone) {
      return NextResponse.json({ error: "Mobile number is required" }, { status: 400 });
    }

    const { data: existingLead } = await supabase
      .from("leads")
      .select("id, completed_at")
      .eq("tenant_id", tenant.id)
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (existingLead && existingLead.completed_at) {
      return NextResponse.json(
        { error: "This email is already registered. Please sign in instead." },
        { status: 400 }
      );
    }
  } else if (flow === "signin") {
    const { data: existingLead } = await supabase
      .from("leads")
      .select("id")
      .eq("tenant_id", tenant.id)
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (!existingLead) {
      return NextResponse.json(
        { error: "No account found with this email. Please sign up first." },
        { status: 400 }
      );
    }
  }

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  setOTP(normalizedEmail, code, tenant.id);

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

  const leadData: any = {
    tenant_id: tenant.id,
    email: normalizedEmail,
    otp_sent_at: new Date().toISOString(),
    email_content: emailHtml,
  };

  if (flow === "signup" && normalizedPhone) {
    leadData.phone = normalizedPhone;
  }

  await supabase.from("leads").upsert(
    leadData,
    { onConflict: "tenant_id,email", ignoreDuplicates: false }
  );

  let emailStatus: "sent" | "failed" = "sent";
  let emailError: string | undefined;

  if (process.env.RESEND_API_KEY) {
    try {
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);

      const { error } = await resend.emails.send({
        from: "COGNNA <noreply@resend.cognna.co>",
        to: normalizedEmail,
        subject: `${code} is your COGNNA verification code`,
        html: emailHtml,
      });

      if (error) {
        console.error("[Resend error]", error);
        emailStatus = "failed";
        emailError = error.message;
      }
    } catch (err) {
      console.error("[Resend exception]", err);
      emailStatus = "failed";
      emailError = err instanceof Error ? err.message : String(err);
    }
  } else {
    console.log(`[OTP] Code for ${normalizedEmail}: ${code}`);
  }

  await supabase.from("admin_email_logs").insert({
    tenant_id: tenant.id,
    recipient_email: normalizedEmail,
    email_type: "otp",
    email_content: emailHtml,
    status: emailStatus,
    ...(emailError && { error_message: emailError }),
  });

  if (emailStatus === "failed") {
    return NextResponse.json({ error: emailError || "Failed to send email" }, { status: 500 });
  }

  return withTenantCookie(NextResponse.json({ success: true, tenant }), tenant);
}
