import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";

async function getAssignmentProgress(assignmentId: string) {
  const { data } = await supabase
    .from("journey_responses")
    .select("step_index, field_id, value, updated_at")
    .eq("assignment_id", assignmentId)
    .order("updated_at", { ascending: false });

  return data ?? [];
}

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
    .select("id, completed_at")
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
    if (lead.completed_at) {
      return NextResponse.json({ assignment: null, completed: true });
    }

    // No manual assignment — check if tenant has a published journey and auto-assign
    const { data: publishedJourney } = await supabase
      .from("onboarding_flows")
      .select("id, name, steps, template_type")
      .eq("tenant_id", tenant.id)
      .eq("status", "published")
      .eq("is_deleted", 0)
      .single();

    if (!publishedJourney) {
      return NextResponse.json({ assignment: null });
    }

    const { data: newAssignment, error: assignError } = await supabase
      .from("journey_assignments")
      .insert({
        tenant_id: tenant.id,
        lead_id: lead.id,
        journey_id: publishedJourney.id,
        sequence_order: 1,
        assigned_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (assignError || !newAssignment) {
      return NextResponse.json({ assignment: null });
    }

    return NextResponse.json({
      assignment: {
        id: newAssignment.id,
        journey_id: publishedJourney.id,
        journey_name: publishedJourney.name,
        template_type: publishedJourney.template_type ?? "",
        steps: publishedJourney.steps ?? [],
        sequence_order: 1,
        started_at: null,
        progress: [],
      },
    });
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
    return NextResponse.json({ assignment: null, completed: true });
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
        progress: await getAssignmentProgress(lowerIncomplete.id),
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
      progress: await getAssignmentProgress(activeAssignment.id),
    },
  });
}
