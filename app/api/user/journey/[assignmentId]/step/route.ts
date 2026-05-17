import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ assignmentId: string }> }
) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { assignmentId } = await params;
  const { email, step_index, field_id, value } = await req.json();

  if (!email || step_index === undefined || !field_id) {
    return NextResponse.json({ error: "email, step_index, and field_id are required" }, { status: 400 });
  }

  // Verify the lead owns this assignment
  const { data: lead } = await supabase
    .from("leads")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("email", email.toLowerCase().trim())
    .single();

  if (!lead) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: assignment } = await supabase
    .from("journey_assignments")
    .select("id, started_at")
    .eq("id", assignmentId)
    .eq("lead_id", lead.id)
    .single();

  if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

  // Upsert the step response
  const { error: upsertError } = await supabase
    .from("journey_responses")
    .upsert(
      {
        tenant_id: tenant.id,
        assignment_id: assignmentId,
        step_index,
        field_id,
        value,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "assignment_id,step_index,field_id" }
    );

  if (upsertError) return NextResponse.json({ error: upsertError.message }, { status: 500 });

  // Set started_at if this is the first step
  if (!assignment.started_at) {
    await supabase
      .from("journey_assignments")
      .update({ started_at: new Date().toISOString() })
      .eq("id", assignmentId);
  }

  return NextResponse.json({ success: true });
}
