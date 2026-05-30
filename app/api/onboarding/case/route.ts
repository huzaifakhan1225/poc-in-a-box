import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";
import { verifyUserToken, USER_COOKIE } from "@/lib/user-auth";

export async function POST(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const token = req.cookies.get(USER_COOKIE)?.value;
  const session = token ? await verifyUserToken(token) : null;

  if (!session?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetch the lead
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("id, email, company_size, industry")
    .eq("tenant_id", tenant.id)
    .eq("email", session.email.toLowerCase().trim())
    .single();

  if (leadError || !lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  // Check if there is an active case participant record for this lead
  const { data: existingParticipant } = await supabase
    .from("onboarding_case_participants")
    .select("case_id, onboarding_cases(*)")
    .eq("lead_id", lead.id)
    .limit(1)
    .maybeSingle();

  if (existingParticipant?.onboarding_cases) {
    const activeCase = existingParticipant.onboarding_cases as any;
    if (activeCase.status !== "completed") {
      return NextResponse.json({ success: true, case: activeCase });
    }
  }

  // Try to find a case sponsored by this lead that is not completed
  const { data: existingCase } = await supabase
    .from("onboarding_cases")
    .select("*")
    .eq("tenant_id", tenant.id)
    .eq("sponsor_lead_id", lead.id)
    .neq("status", "completed")
    .limit(1)
    .maybeSingle();

  if (existingCase) {
    // Ensure participant record exists
    const { data: part } = await supabase
      .from("onboarding_case_participants")
      .select("id")
      .eq("case_id", existingCase.id)
      .eq("lead_id", lead.id)
      .maybeSingle();

    if (!part) {
      await supabase.from("onboarding_case_participants").insert({
        case_id: existingCase.id,
        lead_id: lead.id,
        role: "executive",
        invited_email: lead.email,
        status: "accepted",
        accepted_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ success: true, case: existingCase });
  }

  // Create new onboarding case
  const { data: newCase, error: caseError } = await supabase
    .from("onboarding_cases")
    .insert({
      tenant_id: tenant.id,
      sponsor_lead_id: lead.id,
      company_name: lead.industry ? `${lead.industry} Corp` : "My Company",
      status: "draft",
    })
    .select("*")
    .single();

  if (caseError || !newCase) {
    return NextResponse.json({ error: caseError?.message || "Failed to create case" }, { status: 500 });
  }

  // Create executive participant record
  const { error: partError } = await supabase
    .from("onboarding_case_participants")
    .insert({
      case_id: newCase.id,
      lead_id: lead.id,
      role: "executive",
      invited_email: lead.email,
      status: "accepted",
      accepted_at: new Date().toISOString(),
    });

  if (partError) {
    return NextResponse.json({ error: partError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, case: newCase });
}
