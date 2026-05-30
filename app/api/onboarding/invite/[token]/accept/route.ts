import { NextRequest, NextResponse } from "next/server";
import { verifyOTP } from "@/lib/otp-store";
import { supabase } from "@/lib/supabase";
import { requireTenant, withTenantCookie } from "@/lib/tenant";
import { signUserToken, USER_COOKIE, USER_SESSION_MAX_AGE } from "@/lib/user-auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { token } = await params;
  const { email, code } = await req.json();

  const normalizedEmail = String(email ?? "").toLowerCase().trim();

  if (!token || !normalizedEmail || !code) {
    return NextResponse.json({ error: "Token, email, and verification code required" }, { status: 400 });
  }

  // 1. Verify OTP
  const validOtp = verifyOTP(normalizedEmail, code.trim(), tenant.id);
  if (!validOtp) {
    return NextResponse.json({ error: "Invalid or expired verification code" }, { status: 400 });
  }

  // 2. Find and validate invite
  const { data: invite, error: inviteError } = await supabase
    .from("onboarding_invites")
    .select("*")
    .eq("token", token)
    .single();

  if (inviteError || !invite) {
    return NextResponse.json({ error: "Invalid invite token" }, { status: 404 });
  }

  if (new Date(invite.expires_at) < new Date()) {
    return NextResponse.json({ error: "Invite has expired" }, { status: 400 });
  }

  if (invite.accepted_at) {
    return NextResponse.json({ error: "Invite already accepted" }, { status: 400 });
  }

  if (invite.invited_email.toLowerCase().trim() !== normalizedEmail) {
    return NextResponse.json({ error: "Email does not match the invitation" }, { status: 400 });
  }

  // 3. Create or find lead for the technical teammate
  const { data: existingLead } = await supabase
    .from("leads")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("email", normalizedEmail)
    .maybeSingle();

  let leadId = existingLead?.id;

  if (!existingLead) {
    const { data: newLead, error: leadCreateError } = await supabase
      .from("leads")
      .insert({
        tenant_id: tenant.id,
        email: normalizedEmail,
        otp_verified_at: new Date().toISOString(),
        persona: "SOC Analyst", // default persona for technical contributor
        completed_at: null, // not completed onboarding yet
      })
      .select("id")
      .single();

    if (leadCreateError || !newLead) {
      return NextResponse.json({ error: leadCreateError?.message || "Failed to create lead" }, { status: 500 });
    }
    leadId = newLead.id;
  } else {
    // Update verification timestamp
    await supabase
      .from("leads")
      .update({ otp_verified_at: new Date().toISOString() })
      .eq("id", leadId);
  }

  // 4. Update participant record
  const { data: participant, error: partError } = await supabase
    .from("onboarding_case_participants")
    .select("id")
    .eq("case_id", invite.case_id)
    .eq("invited_email", normalizedEmail)
    .maybeSingle();

  if (partError || !participant) {
    return NextResponse.json({ error: "Participant invitation not found for this case" }, { status: 404 });
  }

  const now = new Date().toISOString();
  await supabase
    .from("onboarding_case_participants")
    .update({
      lead_id: leadId,
      status: "accepted",
      accepted_at: now,
    })
    .eq("id", participant.id);

  // 5. Update invite record
  await supabase
    .from("onboarding_invites")
    .update({ accepted_at: now })
    .eq("id", invite.id);

  // 6. Update case status to technical_pending
  await supabase
    .from("onboarding_cases")
    .update({ status: "technical_pending", updated_at: now })
    .eq("id", invite.case_id);

  // 7. Issue a user session JWT
  const userToken = await signUserToken({
    sub: leadId!,
    email: normalizedEmail,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
  });

  const res = NextResponse.json({
    success: true,
    caseId: invite.case_id,
  });

  res.cookies.set(USER_COOKIE, userToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: USER_SESSION_MAX_AGE,
    path: "/",
  });

  return withTenantCookie(res, tenant);
}
