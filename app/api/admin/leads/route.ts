import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  const { data, error } = await supabase
    .from("leads")
    .select("id, email, phone, persona, industry, company_size, main_challenge, otp_verified_at, completed_at, created_at")
    .eq("tenant_id", admin.session.activeTenantId)
    .eq("is_deleted", 0)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const leads = data || [];

  if (leads.length === 0) {
    return NextResponse.json({ leads: [], tenant: { id: admin.session.activeTenantId, slug: admin.session.tenantSlug, name: admin.session.tenantName } });
  }

  // Batch-fetch journey responses to fill profile fields that are null in the leads table
  const leadIds = leads.map((l) => l.id);

  const { data: assignments } = await supabase
    .from("journey_assignments")
    .select("id, lead_id")
    .in("lead_id", leadIds)
    .eq("tenant_id", admin.session.activeTenantId);

  const assignmentIds = (assignments || []).map((a) => a.id);

  let responses: { assignment_id: string; field_id: string; value: unknown }[] = [];
  if (assignmentIds.length > 0) {
    const { data: resp } = await supabase
      .from("journey_responses")
      .select("assignment_id, field_id, value")
      .in("assignment_id", assignmentIds)
      .in("field_id", ["soc-2", "soc-3", "soc-4", "soc-5", "amplitude_progress"]);
    responses = resp || [];
  }

  // Build assignment_id → lead_id lookup
  const assignmentToLead: Record<string, string> = {};
  for (const a of assignments || []) {
    assignmentToLead[a.id] = a.lead_id;
  }

  // Build lead_id → merged profile from journey responses
  type ProfilePatch = { persona?: string | null; industry?: string | null; company_size?: string | null; main_challenge?: string | null };
  const profileMap: Record<string, ProfilePatch> = {};

  for (const r of responses) {
    const leadId = assignmentToLead[r.assignment_id];
    if (!leadId) continue;
    if (!profileMap[leadId]) profileMap[leadId] = {};
    const p = profileMap[leadId];

    if (r.field_id === "amplitude_progress") {
      const answers = (r.value as Record<string, unknown> | null)?.answers as Record<string, unknown> | undefined || {};
      if (!p.persona) p.persona = (answers.title as string) || null;
      if (!p.industry) p.industry = (answers.industry as string) || null;
      if (!p.company_size) p.company_size = (answers.orgSize as string) || null;
      if (!p.main_challenge) {
        const mg = answers.mainGoal;
        p.main_challenge = Array.isArray(mg) ? String(mg[0] || "") : (mg ? String(mg) : null);
      }
    }
    if (r.field_id === "soc-2") p.industry = String(r.value || "");
    if (r.field_id === "soc-3") p.company_size = String(r.value || "");
    if (r.field_id === "soc-4") p.persona = String(r.value || "");
    if (r.field_id === "soc-5") {
      const val = r.value;
      p.main_challenge = Array.isArray(val) ? String((val as unknown[])[0] || "") : String(val || "");
    }
  }

  // Fetch which leads have sizing assessments
  const { data: assessments } = await supabase
    .from("sizing_assessments")
    .select("*")
    .in("lead_id", leadIds);
  
  const sizingMap: Record<string, any> = {};
  for (const a of assessments || []) {
    sizingMap[a.lead_id] = a;
  }

  // Merge: leads table values take priority; journey responses fill nulls
  const mergedLeads = leads.map((lead) => {
    const patch = profileMap[lead.id];
    const sizingAssessment = sizingMap[lead.id] || null;
    return {
      ...lead,
      persona: lead.persona ?? patch?.persona ?? null,
      industry: lead.industry ?? patch?.industry ?? null,
      company_size: lead.company_size ?? patch?.company_size ?? null,
      main_challenge: lead.main_challenge ?? patch?.main_challenge ?? null,
      has_sizing: !!sizingAssessment,
      sizing: sizingAssessment,
    };
  });

  return NextResponse.json({ leads: mergedLeads, tenant: { id: admin.session.activeTenantId, slug: admin.session.tenantSlug, name: admin.session.tenantName } });
}
