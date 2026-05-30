import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";
import { verifyUserToken, USER_COOKIE } from "@/lib/user-auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ caseId: string }> }
) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { caseId } = await params;
  const { section, step_index, field_id, value } = await req.json();

  if (!caseId || !section || step_index === undefined || !field_id) {
    return NextResponse.json({ error: "caseId, section, step_index, and field_id are required" }, { status: 400 });
  }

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

  if (!lead) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Find participant record for this lead and case
  const { data: participant } = await supabase
    .from("onboarding_case_participants")
    .select("id")
    .eq("case_id", caseId)
    .eq("lead_id", lead.id)
    .single();

  if (!participant) {
    return NextResponse.json({ error: "Participant not found for this onboarding case" }, { status: 403 });
  }

  // Upsert the response
  const { error: upsertError } = await supabase
    .from("onboarding_case_responses")
    .upsert(
      {
        case_id: caseId,
        participant_id: participant.id,
        section,
        step_index,
        field_id,
        value,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "case_id,step_index,field_id" }
    );

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 });
  }

  // Update case updated_at
  await supabase
    .from("onboarding_cases")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", caseId);

  return NextResponse.json({ success: true });
}
