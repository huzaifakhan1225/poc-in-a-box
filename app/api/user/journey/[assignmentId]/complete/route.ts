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
  const { email } = await req.json();

  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  const { data: lead } = await supabase
    .from("leads")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("email", email.toLowerCase().trim())
    .single();

  if (!lead) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: assignment } = await supabase
    .from("journey_assignments")
    .select("id, sequence_order, completed_at")
    .eq("id", assignmentId)
    .eq("lead_id", lead.id)
    .single();

  if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  if (assignment.completed_at) return NextResponse.json({ error: "Already completed" }, { status: 400 });

  // Validate all lower-sequence assignments are complete
  const { data: lowerAssignments } = await supabase
    .from("journey_assignments")
    .select("id, sequence_order, completed_at")
    .eq("lead_id", lead.id)
    .lt("sequence_order", assignment.sequence_order);

  const blockedBy = (lowerAssignments ?? []).find((a) => !a.completed_at);
  if (blockedBy) {
    return NextResponse.json(
      { error: "Previous journeys must be completed first" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("journey_assignments")
    .update({ completed_at: now })
    .eq("id", assignmentId);

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  // Find next pending assignment
  const { data: nextAssignment } = await supabase
    .from("journey_assignments")
    .select("id, journey_id, sequence_order")
    .eq("lead_id", lead.id)
    .is("completed_at", null)
    .order("sequence_order", { ascending: true })
    .limit(1)
    .single();

  if (!nextAssignment) {
    const { error: leadUpdateError } = await supabase
      .from("leads")
      .update({ completed_at: now })
      .eq("id", lead.id);

    if (leadUpdateError) {
      return NextResponse.json({ error: leadUpdateError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true, nextAssignment: nextAssignment ?? null });
}
