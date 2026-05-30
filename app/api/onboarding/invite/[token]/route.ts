import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { token } = await params;

  if (!token) {
    return NextResponse.json({ error: "Token is required" }, { status: 400 });
  }

  // Find the invite
  const { data: invite, error: inviteError } = await supabase
    .from("onboarding_invites")
    .select("*")
    .eq("token", token)
    .single();

  if (inviteError || !invite) {
    return NextResponse.json({ error: "Invalid or expired invite token" }, { status: 404 });
  }

  // Check if expired, revoked, or already accepted
  if (new Date(invite.expires_at) < new Date()) {
    return NextResponse.json({ error: "Invite token has expired" }, { status: 400 });
  }
  if (invite.accepted_at) {
    return NextResponse.json({ error: "Invite has already been accepted" }, { status: 400 });
  }
  if (invite.revoked_at) {
    return NextResponse.json({ error: "Invite has been revoked" }, { status: 400 });
  }

  // Load the case
  const { data: onboardingCase } = await supabase
    .from("onboarding_cases")
    .select("*")
    .eq("id", invite.case_id)
    .single();

  if (!onboardingCase) {
    return NextResponse.json({ error: "Associated case not found" }, { status: 404 });
  }

  // Load the inviter (sponsor)
  const { data: sponsor } = await supabase
    .from("leads")
    .select("email")
    .eq("id", invite.invited_by_lead_id)
    .single();

  return NextResponse.json({
    valid: true,
    companyName: onboardingCase.company_name,
    invitedEmail: invite.invited_email,
    inviterEmail: sponsor?.email || "an Executive",
    caseId: invite.case_id,
  });
}
