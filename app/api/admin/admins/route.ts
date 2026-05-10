import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant, normalizeTenantRole } from "@/lib/tenant";

// GET — list all admins for the active tenant
export async function GET(req: NextRequest) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { data, error } = await supabase
    .from("admins")
    .select("id, email, role_type, created_at")
    .eq("tenant_id", admin.session.activeTenantId)
    .order("created_at", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ admins: data || [] });
}

const DEFAULT_PASSWORD = "12345";

// POST — create an admin for the active tenant (owner only)
// Body: { email, role_type }
export async function POST(req: NextRequest) {
  const admin = await requireAdminTenant(req, "owner");
  if ("response" in admin) return admin.response;

  const { email, phone, role_type = "viewer" } = await req.json();

  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  const role = normalizeTenantRole(role_type);

  const password_hash = await bcrypt.hash(DEFAULT_PASSWORD, 12);

  const { data, error } = await supabase
    .from("admins")
    .insert({
      tenant_id: admin.session.activeTenantId,
      email: email.toLowerCase(),
      password_hash,
      role_type: role,
      ...(phone?.trim() && { phone: phone.trim() }),
    })
    .select("id, email, role_type, created_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Send welcome email with default credentials
  const loginUrl = `${process.env.NEXT_PUBLIC_URL || "http://localhost:3000"}/admin/login`;
  const emailHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; background: #080c14; color: #f1f5f9; padding: 48px 40px; border-radius: 16px;">
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 40px;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L3 7v5c0 5.25 3.75 10.15 9 11.25C17.25 22.15 21 17.25 21 12V7L12 2z" fill="#60a5fa"/>
        </svg>
        <span style="font-size: 17px; font-weight: 700; letter-spacing: -0.02em;">COGNNA</span>
      </div>

      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 8px; color: #f1f5f9;">Welcome to COGNNA Admin Portal</h1>
      <p style="color: #94a3b8; line-height: 1.6; margin: 0 0 32px; font-size: 15px;">
        Your admin account has been created. Use the credentials below to sign in. You will be required to change your password on first login.
      </p>

      <div style="background: #0f172a; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 24px; margin-bottom: 28px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="color: #64748b; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; padding: 6px 0;">Login URL</td>
            <td style="padding: 6px 0;">
              <a href="${loginUrl}" style="color: #60a5fa; font-size: 14px; text-decoration: none;">${loginUrl}</a>
            </td>
          </tr>
          <tr>
            <td style="color: #64748b; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.05);">Email</td>
            <td style="padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.05); color: #e2e8f0; font-size: 14px;">${email.toLowerCase()}</td>
          </tr>
          <tr>
            <td style="color: #64748b; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.05);">Temporary Password</td>
            <td style="padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.05);">
              <span style="font-family: monospace; font-size: 18px; font-weight: 700; color: #60a5fa; letter-spacing: 4px;">${DEFAULT_PASSWORD}</span>
            </td>
          </tr>
        </table>
      </div>

      <div style="background: #1e1b0f; border: 1px solid rgba(234,179,8,0.2); border-radius: 10px; padding: 16px; margin-bottom: 28px;">
        <p style="color: #eab308; font-size: 13px; margin: 0; line-height: 1.6;">
          <strong>Important:</strong> You will be prompted to set a new password immediately after your first login. Keep your credentials confidential.
        </p>
      </div>

      <a href="${loginUrl}" style="display: inline-block; background: #3b82f6; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 28px; border-radius: 10px;">
        Sign In to Admin Portal →
      </a>

      <p style="color: #334155; font-size: 13px; margin: 32px 0 0; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.06);">
        If you did not expect this email, please contact your administrator immediately.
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
        to: email.toLowerCase(),
        subject: "Your COGNNA Admin Account Has Been Created",
        html: emailHtml,
      });
      if (resendError) {
        emailStatus = "failed";
        emailError = resendError.message;
        console.error("[Resend] Failed to send welcome email:", resendError);
      }
    } catch (err) {
      emailStatus = "failed";
      emailError = err instanceof Error ? err.message : String(err);
      console.error("[Resend] Failed to send welcome email:", err);
    }
  } else {
    console.log(`[Admin created] Email: ${email}, Password: ${DEFAULT_PASSWORD}`);
  }

  await supabase.from("admin_email_logs").insert({
    tenant_id: admin.session.activeTenantId,
    recipient_email: email.toLowerCase(),
    email_type: "welcome",
    email_content: emailHtml,
    status: emailStatus,
    ...(emailError && { error_message: emailError }),
  });

  return NextResponse.json({ admin: data }, { status: 201 });
}
