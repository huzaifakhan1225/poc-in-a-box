import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";
import { verifyUserToken, USER_COOKIE } from "@/lib/user-auth";

export async function GET(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const token = req.cookies.get(USER_COOKIE)?.value;
  const session = token ? await verifyUserToken(token) : null;

  if (!session?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  // Find active participant record
  const { data: participant, error } = await supabase
    .from("onboarding_case_participants")
    .select("id, case_id, role, status")
    .eq("lead_id", lead.id)
    .neq("status", "completed")
    .limit(1)
    .maybeSingle();

  if (error || !participant) {
    // If no in-progress participant, check completed ones to see if there is a case
    const { data: completedPart } = await supabase
      .from("onboarding_case_participants")
      .select("id, case_id, role, status")
      .eq("lead_id", lead.id)
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (completedPart) {
      const { data: onboardingCase } = await supabase
        .from("onboarding_cases")
        .select("*")
        .eq("id", completedPart.case_id)
        .single();

      return NextResponse.json({
        case: onboardingCase,
        role: completedPart.role,
        participantId: completedPart.id,
        participantStatus: completedPart.status,
      });
    }

    return NextResponse.json({ case: null });
  }

  // Fetch the case
  const { data: onboardingCase } = await supabase
    .from("onboarding_cases")
    .select("*")
    .eq("id", participant.case_id)
    .single();

  return NextResponse.json({
    case: onboardingCase,
    role: participant.role,
    participantId: participant.id,
    participantStatus: participant.status,
  });
}
