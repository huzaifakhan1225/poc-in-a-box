import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const email = req.nextUrl.searchParams.get("email")?.toLowerCase().trim();
  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  // Look up the lead
  const { data: lead } = await supabase
    .from("leads")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("email", email)
    .single();

  if (!lead) {
    return NextResponse.json({ assignment: null });
  }

  // Fetch all assignments ordered by sequence
  const { data: assignments } = await supabase
    .from("journey_assignments")
    .select("id, journey_id, sequence_order, assigned_at, started_at, completed_at")
    .eq("lead_id", lead.id)
    .order("sequence_order", { ascending: true });

  if (!assignments || assignments.length === 0) {
    return NextResponse.json({ assignment: null });
  }

  // Find the next active assignment: all lower-sequence ones must be completed
  let activeAssignment = null;
  for (const a of assignments) {
    if (!a.completed_at) {
      activeAssignment = a;
      break;
    }
  }

  if (!activeAssignment) {
    return NextResponse.json({ assignment: null });
  }

  // Verify all lower sequence assignments are complete
  const lowerIncomplete = assignments.find(
    (a) => a.sequence_order < activeAssignment!.sequence_order && !a.completed_at
  );
  if (lowerIncomplete) {
    // Return the lowest incomplete assignment instead
    const { data: journey } = await supabase
      .from("onboarding_flows")
      .select("id, name, steps, template_type")
      .eq("is_deleted", 0)
      .eq("id", lowerIncomplete.journey_id)
      .single();

    return NextResponse.json({
      assignment: {
        id: lowerIncomplete.id,
        journey_id: lowerIncomplete.journey_id,
        journey_name: journey?.name ?? "",
        template_type: journey?.template_type ?? "",
        steps: journey?.steps ?? [],
        sequence_order: lowerIncomplete.sequence_order,
        started_at: lowerIncomplete.started_at,
      },
    });
  }

  // Fetch the journey steps
  const { data: journey } = await supabase
    .from("onboarding_flows")
    .select("id, name, steps, template_type")
    .eq("id", activeAssignment.journey_id)
    .single();

  if (!journey) {
    return NextResponse.json({ assignment: null });
  }

  return NextResponse.json({
    assignment: {
      id: activeAssignment.id,
      journey_id: activeAssignment.journey_id,
      journey_name: journey.name,
      template_type: journey.template_type ?? "",
      steps: journey.steps ?? [],
      sequence_order: activeAssignment.sequence_order,
      started_at: activeAssignment.started_at,
    },
  });
}
