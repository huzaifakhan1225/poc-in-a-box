import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";
import { verifyUserToken, USER_COOKIE } from "@/lib/user-auth";

export interface TeamMemberDashboard {
  email: string;
  name: string | null;
  status: "pending" | "completed";
  assets: string[];
  assetCount: number;
  answers: {
    industry: string;
    orgSize: string;
    title: string;
    mainGoal: string[];
  };
}

export async function GET(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const token = req.cookies.get(USER_COOKIE)?.value;
  const session = token ? await verifyUserToken(token) : null;
  if (!session?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Find the lead
  const { data: lead } = await supabase
    .from("leads")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("email", session.email.toLowerCase().trim())
    .maybeSingle();

  if (!lead) return NextResponse.json({ members: [] });

  // Find the case sponsored by this lead
  const { data: activeCase } = await supabase
    .from("onboarding_cases")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("sponsor_lead_id", lead.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!activeCase) return NextResponse.json({ members: [] });

  // Get all participants for this case
  const { data: participants } = await supabase
    .from("onboarding_case_participants")
    .select("id, invited_email, invited_name, lead_id, status")
    .eq("case_id", activeCase.id)
    .eq("role", "technical_contributor");

  if (!participants || participants.length === 0) {
    return NextResponse.json({ members: [] });
  }

  // For participants who accepted, fetch their journey progress
  const members: TeamMemberDashboard[] = await Promise.all(
    participants.map(async (p) => {
      const base: TeamMemberDashboard = {
        email: p.invited_email,
        name: p.invited_name ?? null,
        status: "pending",
        assets: [],
        assetCount: 0,
        answers: { industry: "", orgSize: "", title: "", mainGoal: [] },
      };

      if (!p.lead_id) return base;

      // Find their active journey assignment
      const { data: assignment } = await supabase
        .from("journey_assignments")
        .select("id, completed_at")
        .eq("lead_id", p.lead_id)
        .eq("tenant_id", tenant.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!assignment) return base;

      // Fetch amplitude_progress (ordered by updated_at desc — most recent first)
      const { data: progressRows } = await supabase
        .from("journey_responses")
        .select("field_id, value, updated_at")
        .eq("assignment_id", assignment.id)
        .eq("field_id", "amplitude_progress")
        .order("updated_at", { ascending: false })
        .limit(1);

      const progressValue = progressRows?.[0]?.value as Record<string, unknown> | null;
      if (!progressValue) return base;

      const savedAssets = Array.isArray(progressValue.selectedAssets)
        ? (progressValue.selectedAssets as string[])
        : [];

      const savedAnswers = (progressValue.answers ?? {}) as Record<string, unknown>;

      // Consider completed if completed_at is set OR if the delegate reached stage 5 (the dashboard)
      const stageIndex = typeof progressValue.stageIndex === "number" ? progressValue.stageIndex : -1;
      const isCompleted = !!assignment.completed_at || stageIndex >= 5;

      return {
        ...base,
        status: isCompleted ? "completed" : "pending",
        assets: savedAssets,
        assetCount: savedAssets.length,
        answers: {
          industry: typeof savedAnswers.industry === "string" ? savedAnswers.industry : "",
          orgSize: typeof savedAnswers.orgSize === "string" ? savedAnswers.orgSize : "",
          title: typeof savedAnswers.title === "string" ? savedAnswers.title : "",
          mainGoal: Array.isArray(savedAnswers.mainGoal) ? (savedAnswers.mainGoal as string[]) : [],
        },
      };
    })
  );

  return NextResponse.json({ members });
}
