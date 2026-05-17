import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";
import { JOURNEY_TEMPLATES, TemplateId } from "@/app/admin/journeys/templates";

export async function GET(req: NextRequest) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  const { data: journeys, error } = await supabase
    .from("onboarding_flows")
    .select("id, name, description, status, template_type, steps, created_at, updated_at")
    .eq("tenant_id", admin.session.activeTenantId)
    .eq("is_deleted", 0)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Fetch assignment counts per journey
  const journeyIds = (journeys || []).map((j) => j.id);
  let assignmentStats: Record<string, { assigned: number; completed: number }> = {};

  if (journeyIds.length > 0) {
    const { data: assignments } = await supabase
      .from("journey_assignments")
      .select("journey_id, completed_at")
      .in("journey_id", journeyIds);

    for (const a of assignments || []) {
      if (!assignmentStats[a.journey_id]) {
        assignmentStats[a.journey_id] = { assigned: 0, completed: 0 };
      }
      assignmentStats[a.journey_id].assigned++;
      if (a.completed_at) assignmentStats[a.journey_id].completed++;
    }
  }

  const enriched = (journeys || []).map((j) => ({
    ...j,
    step_count: Array.isArray(j.steps) ? j.steps.length : 0,
    assigned_count: assignmentStats[j.id]?.assigned ?? 0,
    completed_count: assignmentStats[j.id]?.completed ?? 0,
  }));

  return NextResponse.json({ journeys: enriched });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { name, template_type = "blank" } = await req.json();

  if (!name?.trim()) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const templateSteps = JOURNEY_TEMPLATES[template_type as TemplateId]?.steps ?? [];

  const { data, error } = await supabase
    .from("onboarding_flows")
    .insert({
      tenant_id: admin.session.activeTenantId,
      name: name.trim(),
      description: "",
      status: "draft",
      template_type,
      steps: templateSteps,
    })
    .select("id, name, description, status, template_type, steps, created_at, updated_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "A journey with this name already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ journey: data }, { status: 201 });
}
