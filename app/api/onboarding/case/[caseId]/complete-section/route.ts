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
  const { section } = await req.json(); // "business" | "technical"

  if (!caseId || !section) {
    return NextResponse.json({ error: "caseId and section are required" }, { status: 400 });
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

  // Find participant record
  const { data: participant } = await supabase
    .from("onboarding_case_participants")
    .select("*")
    .eq("case_id", caseId)
    .eq("lead_id", lead.id)
    .single();

  if (!participant) {
    return NextResponse.json({ error: "Participant not found for this onboarding case" }, { status: 403 });
  }

  const now = new Date().toISOString();

  // Update participant status to completed
  await supabase
    .from("onboarding_case_participants")
    .update({
      status: "completed",
      completed_at: now,
    })
    .eq("id", participant.id);

  // Fetch all participants for this case to evaluate case status
  const { data: participants } = await supabase
    .from("onboarding_case_participants")
    .select("*")
    .eq("case_id", caseId);

  const execPart = participants?.find((p) => p.role === "executive");
  const techPart = participants?.find((p) => p.role === "technical_contributor");

  let caseStatus = "draft";

  if (execPart?.status === "completed") {
    if (techPart) {
      if (techPart.status === "completed") {
        caseStatus = "completed";
      } else {
        caseStatus = "technical_pending";
      }
    } else {
      // No teammate invited, executive completed everything themselves
      caseStatus = "completed";
    }
  } else {
    // Executive not complete
    if (techPart) {
      caseStatus = techPart.status === "completed" ? "technical_pending" : "delegated";
    } else {
      caseStatus = "draft";
    }
  }

  const caseUpdate: any = {
    status: caseStatus,
    updated_at: now,
  };

  if (caseStatus === "completed") {
    caseUpdate.completed_at = now;
  }

  await supabase
    .from("onboarding_cases")
    .update(caseUpdate)
    .eq("id", caseId);

  // If the executive completed their business section, also update lead's completed_at
  if (section === "business" && execPart) {
    await supabase
      .from("leads")
      .update({ completed_at: now })
      .eq("id", lead.id);
  }

  // If technical contributor completed their section, update technical contributor's lead completed_at
  if (section === "technical" && techPart && techPart.lead_id) {
    await supabase
      .from("leads")
      .update({ completed_at: now })
      .eq("id", techPart.lead_id);
  }

  return NextResponse.json({ success: true, caseStatus });
}
