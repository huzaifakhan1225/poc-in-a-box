import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";
import { verifyUserToken, USER_COOKIE } from "@/lib/user-auth";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const token = req.cookies.get(USER_COOKIE)?.value;
  const session = token ? await verifyUserToken(token) : null;

  if (!session?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { email, name, assignmentId } = await req.json();
  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  // Fetch the lead
  const { data: lead } = await supabase
    .from("leads")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("email", session.email.toLowerCase().trim())
    .single();

  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  // Find active case sponsored by this lead
  const { data: activeCase } = await supabase
    .from("onboarding_cases")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("sponsor_lead_id", lead.id)
    .neq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!activeCase) {
    return NextResponse.json({ error: "No active onboarding case found" }, { status: 400 });
  }

  // Create or update participant record for the teammate
  const teammateEmail = email.toLowerCase().trim();
  const { data: existingParticipant } = await supabase
    .from("onboarding_case_participants")
    .select("*")
    .eq("case_id", activeCase.id)
    .eq("invited_email", teammateEmail)
    .maybeSingle();

  let participantId = existingParticipant?.id;

  if (!existingParticipant) {
    const { data: newPart, error: partError } = await supabase
      .from("onboarding_case_participants")
      .insert({
        case_id: activeCase.id,
        role: "technical_contributor",
        invited_email: teammateEmail,
        invited_name: name || null,
        status: "invited",
      })
      .select("id")
      .single();

    if (partError || !newPart) {
      return NextResponse.json({ error: partError?.message || "Failed to create participant" }, { status: 500 });
    }
    participantId = newPart.id;
  }

  // Update case status to delegated
  await supabase
    .from("onboarding_cases")
    .update({ status: "delegated", updated_at: new Date().toISOString() })
    .eq("id", activeCase.id);

  // Look up the inviter's current journey assignment by the assignmentId passed from the frontend
  const { data: inviterAssignment } = assignmentId
    ? await supabase
        .from("journey_assignments")
        .select("journey_id")
        .eq("id", assignmentId)
        .eq("lead_id", lead.id)
        .maybeSingle()
    : { data: null };

  // Generate invite token
  const inviteToken = crypto.randomBytes(16).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

  const { error: inviteError } = await supabase
    .from("onboarding_invites")
    .insert({
      case_id: activeCase.id,
      invited_by_lead_id: lead.id,
      invited_email: teammateEmail,
      invited_role: "technical_contributor",
      token: inviteToken,
      expires_at: expiresAt.toISOString(),
      journey_id: inviterAssignment?.journey_id ?? null,
    });

  if (inviteError) {
    return NextResponse.json({ error: inviteError.message }, { status: 500 });
  }

  const inviteLink = `${process.env.NEXT_PUBLIC_URL || "http://localhost:3000"}/onboarding/invite?token=${inviteToken}${tenantResult.tenant.slug ? `&tenant=${tenantResult.tenant.slug}` : ""}`;

  const emailHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; background: #080c14; color: #f1f5f9; padding: 48px 40px; border-radius: 16px;">
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 16px; color: #f1f5f9;">Technical Onboarding Invite</h1>
      <p style="color: #94a3b8; line-height: 1.6; margin: 0 0 24px; font-size: 15px;">
        You have been invited to complete the technical onboarding for ${activeCase.company_name || "your company"}.
      </p>
      <div style="text-align: center; margin-bottom: 24px;">
        <a href="${inviteLink}" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Complete Technical Onboarding</a>
      </div>
      <p style="color: #475569; font-size: 12px; margin: 0;">
        Or copy and paste this link: ${inviteLink}
      </p>
    </div>
  `;

  let emailStatus: "sent" | "failed" = "sent";
  let emailError: string | undefined;

  // Optionally send email via Resend
  if (process.env.RESEND_API_KEY) {
    try {
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);

      const { error: resendError } = await resend.emails.send({
        from: "COGNNA <noreply@resend.cognna.co>",
        to: teammateEmail,
        subject: `Complete technical onboarding for ${activeCase.company_name || "COGNNA"}`,
        html: emailHtml,
      });

      if (resendError) {
        emailStatus = "failed";
        emailError = resendError.message;
        console.error("[Invite Email send failed]", resendError);
      }
    } catch (err) {
      emailStatus = "failed";
      emailError = err instanceof Error ? err.message : String(err);
      console.error("[Invite Email send exception]", err);
    }
  }

  // Insert into admin_email_logs
  await supabase.from("admin_email_logs").insert({
    tenant_id: tenant.id,
    recipient_email: teammateEmail,
    email_type: "teammate_invite",
    email_content: emailHtml,
    status: emailStatus,
    ...(emailError && { error_message: emailError }),
  });

  return NextResponse.json({
    success: true,
    inviteLink,
    token: inviteToken,
  });
}
