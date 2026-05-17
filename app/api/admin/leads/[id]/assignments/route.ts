import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  const { id: leadId } = await params;

  // Verify lead belongs to this tenant
  const { data: lead } = await supabase
    .from("leads")
    .select("id")
    .eq("id", leadId)
    .eq("tenant_id", admin.session.activeTenantId)
    .single();

  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const { data: assignments, error } = await supabase
    .from("journey_assignments")
    .select("id, journey_id, sequence_order, assigned_at, started_at, completed_at")
    .eq("lead_id", leadId)
    .order("sequence_order", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const assignmentIds = (assignments || []).map((a) => a.id);
  const journeyIds = [...new Set((assignments || []).map((a) => a.journey_id))];

  // Fetch journey names + step counts
  let journeyMap: Record<string, { name: string; step_count: number }> = {};
  if (journeyIds.length > 0) {
    const { data: journeys } = await supabase
      .from("onboarding_flows")
      .select("id, name, steps")
      .in("id", journeyIds);

    for (const j of journeys || []) {
      journeyMap[j.id] = {
        name: j.name,
        step_count: Array.isArray(j.steps) ? j.steps.length : 0,
      };
    }
  }

  // Fetch response counts per assignment
  let responseCounts: Record<string, number> = {};
  if (assignmentIds.length > 0) {
    const { data: responses } = await supabase
      .from("journey_responses")
      .select("assignment_id, step_index")
      .in("assignment_id", assignmentIds);

    for (const r of responses || []) {
      if (!responseCounts[r.assignment_id]) responseCounts[r.assignment_id] = 0;
      responseCounts[r.assignment_id]++;
    }
  }

  const enriched = (assignments || []).map((a) => {
    const journey = journeyMap[a.journey_id] ?? { name: "Unknown", step_count: 0 };
    const stepsDone = responseCounts[a.id] ?? 0;
    const status = a.completed_at
      ? "completed"
      : a.started_at
      ? "in_progress"
      : "not_started";
    const completion_percentage =
      journey.step_count > 0 ? Math.round((stepsDone / journey.step_count) * 100) : 0;

    return {
      id: a.id,
      journey_id: a.journey_id,
      journey_name: journey.name,
      step_count: journey.step_count,
      sequence_order: a.sequence_order,
      assigned_at: a.assigned_at,
      started_at: a.started_at,
      completed_at: a.completed_at,
      status,
      completion_percentage,
    };
  });

  return NextResponse.json({ assignments: enriched });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { id: leadId } = await params;
  const { journey_id, sequence_order = 1 } = await req.json();

  if (!journey_id) {
    return NextResponse.json({ error: "journey_id is required" }, { status: 400 });
  }

  // Verify lead belongs to tenant
  const { data: lead } = await supabase
    .from("leads")
    .select("id")
    .eq("id", leadId)
    .eq("tenant_id", admin.session.activeTenantId)
    .single();

  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  // Verify journey belongs to tenant and is published
  const { data: journey } = await supabase
    .from("onboarding_flows")
    .select("id, status")
    .eq("id", journey_id)
    .eq("tenant_id", admin.session.activeTenantId)
    .single();

  if (!journey) return NextResponse.json({ error: "Journey not found" }, { status: 404 });
  if (journey.status !== "published") {
    return NextResponse.json({ error: "Only published journeys can be assigned" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("journey_assignments")
    .insert({
      tenant_id: admin.session.activeTenantId,
      lead_id: leadId,
      journey_id,
      sequence_order,
    })
    .select("id, journey_id, sequence_order, assigned_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "This journey is already assigned to this user" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ assignment: data }, { status: 201 });
}
