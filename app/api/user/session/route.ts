import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { verifyUserToken, USER_COOKIE } from "@/lib/user-auth";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(USER_COOKIE)?.value;
  const session = token ? await verifyUserToken(token) : null;

  if (!session?.tenantId || !session.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: lead } = await supabase
    .from("leads")
    .select("id, email, persona, industry, company_size, main_challenge, completed_at")
    .eq("tenant_id", session.tenantId)
    .eq("email", session.email.toLowerCase().trim())
    .single();

  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  const profile = {
    email: lead.email,
    persona: lead.persona ?? "",
    industry: lead.industry ?? "",
    companySize: lead.company_size ?? "",
    mainChallenge: lead.main_challenge ?? "",
  };

  let hasProfile = !!(lead.persona && lead.industry && lead.company_size && lead.main_challenge);

  // 1. Fetch published onboarding flow for the tenant to determine template_type
  const { data: publishedJourney } = await supabase
    .from("onboarding_flows")
    .select("id, template_type")
    .eq("tenant_id", session.tenantId)
    .eq("status", "published")
    .eq("is_deleted", 0)
    .limit(1)
    .maybeSingle();

  // 2. Fetch the assignment and its template type/progress
  const { data: assignment } = await supabase
    .from("journey_assignments")
    .select("id, journey_id")
    .eq("lead_id", lead.id)
    .order("assigned_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let templateType = publishedJourney?.template_type || "custom";
  let amplitudeProgress = null;

  if (assignment) {
    if (!publishedJourney || publishedJourney.id !== assignment.journey_id) {
      const { data: j } = await supabase
        .from("onboarding_flows")
        .select("template_type")
        .eq("id", assignment.journey_id)
        .limit(1)
        .maybeSingle();
      if (j?.template_type) {
        templateType = j.template_type;
      }
    }

    const { data: responses } = await supabase
      .from("journey_responses")
      .select("field_id, value")
      .eq("assignment_id", assignment.id);

    const ampProgress = responses?.find((r) => r.field_id === "amplitude_progress");
    if (ampProgress) {
      amplitudeProgress = ampProgress.value;
      const answers = (amplitudeProgress as any)?.answers || {};
      profile.persona = answers.title || profile.persona;
      profile.industry = answers.industry || profile.industry;
      profile.companySize = answers.orgSize || profile.companySize;
      profile.mainChallenge = answers.mainGoal?.[0] || profile.mainChallenge;
    }

    for (const r of responses || []) {
      if (r.field_id === "soc-2") profile.industry = String(r.value || "");
      if (r.field_id === "soc-3") profile.companySize = String(r.value || "");
      if (r.field_id === "soc-4") profile.persona = String(r.value || "");
      if (r.field_id === "soc-5") {
        const val = r.value;
        profile.mainChallenge = Array.isArray(val) ? String(val[0] || "") : String(val || "");
      }
    }
  }

  // Ensure they can access the dashboard if they have a completed profile or completed timestamp
  if (lead.completed_at || (profile.persona && profile.industry && profile.companySize)) {
    hasProfile = true;
  }

  return NextResponse.json({
    authenticated: true,
    completedAt: lead.completed_at,
    hasProfile,
    profile: hasProfile ? profile : null,
    templateType,
    amplitudeProgress,
  });
}
