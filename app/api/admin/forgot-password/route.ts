import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getTenantHint, resolveTenantByHint } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const email = (body.email as string | undefined)?.toLowerCase().trim();

  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  // Resolve tenant from body or request hints
  const tenantHint = (body.tenant as string | undefined)?.trim() || getTenantHint(req);
  const tenant = await resolveTenantByHint(tenantHint);

  // Look up the admin — scoped by tenant if we can resolve one, otherwise cross-tenant
  let query = supabase
    .from("admins")
    .select("id, tenant_id, email")
    .eq("email", email);

  if (tenant) {
    query = query.eq("tenant_id", tenant.id);
  }

  const { data: admins } = await query.limit(1);
  const admin = admins?.[0];

  if (admin) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    await supabase
      .from("admins")
      .update({ reset_token: tokenHash, reset_token_expires_at: expiresAt })
      .eq("id", admin.id);

    const resetUrl = `${process.env.NEXT_PUBLIC_URL || "http://localhost:3000"}/admin/reset-password?token=${rawToken}`;

    const emailHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; background: #080c14; color: #f1f5f9; padding: 48px 40px; border-radius: 16px;">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 40px;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L3 7v5c0 5.25 3.75 10.15 9 11.25C17.25 22.15 21 17.25 21 12V7L12 2z" fill="#60a5fa"/>
          </svg>
          <span style="font-size: 17px; font-weight: 700; letter-spacing: -0.02em;">COGNNA</span>
        </div>

        <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 8px; color: #f1f5f9;">Reset Your Password</h1>
        <p style="color: #94a3b8; line-height: 1.6; margin: 0 0 32px; font-size: 15px;">
          We received a request to reset the password for <strong style="color: #e2e8f0;">${email}</strong>.
          This link expires in 1 hour. If you didn't request this, you can safely ignore this email.
        </p>

        <div style="background: #0f172a; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 24px; margin-bottom: 28px;">
          <p style="color: #64748b; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 8px;">Reset Link</p>
          <a href="${resetUrl}" style="color: #60a5fa; font-size: 13px; text-decoration: none; word-break: break-all;">${resetUrl}</a>
        </div>

        <a href="${resetUrl}" style="display: inline-block; background: #3b82f6; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 28px; border-radius: 10px;">
          Reset Password →
        </a>

        <div style="background: #1e1b0f; border: 1px solid rgba(234,179,8,0.2); border-radius: 10px; padding: 16px; margin-top: 28px; margin-bottom: 28px;">
          <p style="color: #eab308; font-size: 13px; margin: 0; line-height: 1.6;">
            <strong>Security notice:</strong> This link expires in 1 hour and can only be used once.
          </p>
        </div>

        <p style="color: #334155; font-size: 13px; margin: 0; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.06);">
          If you didn't request a password reset, no action is needed. Your password will remain unchanged.
        </p>
      </div>
    `;

    let emailStatus: "sent" | "failed" = "sent";
    let emailError: string | undefined;

    if (process.env.RESEND_API_KEY) {
      try {
        const { Resend } = await import("resend");
        const resend = new Resend(process.env.RESEND_API_KEY);
        const { error: resendError } = await resend.emails.send({
          from: "COGNNA <noreply@resend.cognna.co>",
          to: email,
          subject: "Reset your COGNNA Admin password",
          html: emailHtml,
        });
        if (resendError) {
          emailStatus = "failed";
          emailError = resendError.message;
          console.error("[Resend] Failed to send password reset email:", resendError);
        }
      } catch (err) {
        emailStatus = "failed";
        emailError = err instanceof Error ? err.message : String(err);
        console.error("[Resend] Failed to send password reset email:", err);
      }
    } else {
      console.log(`[Forgot password] Reset URL for ${email}: ${resetUrl}`);
    }

    await supabase.from("admin_email_logs").insert({
      tenant_id: admin.tenant_id,
      recipient_email: email,
      email_type: "password_reset",
      email_content: emailHtml,
      status: emailStatus,
      ...(emailError && { error_message: emailError }),
    });
  }

  // Always return success — never reveal whether the email exists
  return NextResponse.json({ success: true });
}
