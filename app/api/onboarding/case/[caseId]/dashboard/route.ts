import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";
import { verifyUserToken, USER_COOKIE } from "@/lib/user-auth";

// Helper to map values to safe SandboxProfile keys
function mapIndustry(raw: string): string {
  const r = String(raw || "").toLowerCase();
  if (r.includes("bank")) return "Banking";
  if (r.includes("health")) return "Healthcare";
  if (r.includes("gov")) return "Government";
  if (r.includes("tech")) return "Tech";
  return "Tech";
}

function mapPersona(raw: string): string {
  const r = String(raw || "").toLowerCase();
  if (r.includes("ciso")) return "CISO";
  if (r.includes("compliance")) return "Compliance Lead";
  if (r.includes("soc") || r.includes("analyst") || r.includes("cto") || r.includes("dev")) return "SOC Analyst";
  if (r.includes("manager") || r.includes("it")) return "IT Manager";
  return "CISO";
}

function mapCompanySize(raw: string): string {
  const r = String(raw || "").toLowerCase().replace(/–/g, "-");
  if (r.includes("1-50") || r.includes("50-100") || r.includes("1-100")) return "1-100";
  if (r.includes("100-500") || r.includes("101-500")) return "101-500";
  return "500+";
}

function mapMainChallenge(goals: any): string {
  const g = Array.isArray(goals) ? goals : [goals];
  const list = g.map((item: any) => String(item || "").toLowerCase());

  if (list.some((x) => x.includes("sama") || x.includes("nca") || x.includes("readiness"))) {
    return "NCA/SAMA readiness";
  }
  if (list.some((x) => x.includes("false") || x.includes("alert"))) {
    return "Too many alerts";
  }
  return "Slow response";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ caseId: string }> }
) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { caseId } = await params;

  if (!caseId) {
    return NextResponse.json({ error: "caseId is required" }, { status: 400 });
  }

  const token = req.cookies.get(USER_COOKIE)?.value;
  const session = token ? await verifyUserToken(token) : null;

  if (!session?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetch all responses for the case
  const { data: responses, error: respError } = await supabase
    .from("onboarding_case_responses")
    .select("field_id, value, section")
    .eq("case_id", caseId);

  if (respError) {
    return NextResponse.json({ error: respError.message }, { status: 500 });
  }

  // Find teammate participant status
  const { data: participants } = await supabase
    .from("onboarding_case_participants")
    .select("*")
    .eq("case_id", caseId);

  const teammatePart = participants?.find((p) => p.role === "technical_contributor");
  const isTechnicalCompleted = teammatePart?.status === "completed";

  // Reconstruct answers from responses
  let rawAnswers: any = {};
  let selectedAssets: string[] = [];
  let amplitudeProgress: any = null;

  (responses || []).forEach((resp) => {
    if (resp.field_id === "environment_config" || resp.field_id === "answers") {
      rawAnswers = { ...rawAnswers, ...resp.value };
    } else if (resp.field_id === "amplitude_progress") {
      amplitudeProgress = resp.value;
      if (resp.value && typeof resp.value === "object") {
        const valObj = resp.value as any;
        if (valObj.answers) {
          rawAnswers = { ...rawAnswers, ...valObj.answers };
        }
        if (Array.isArray(valObj.selectedAssets)) {
          selectedAssets = valObj.selectedAssets;
        }
      }
    } else if (resp.field_id === "selectedAssets") {
      if (Array.isArray(resp.value)) {
        selectedAssets = resp.value;
      }
    } else {
      rawAnswers[resp.field_id] = resp.value;
    }
  });

  // Apply fallback assets if teammate hasn't completed or no assets are selected
  const defaultAssets = ["windows", "linux", "mac", "dc", "firewall", "ids", "dns", "ad"];
  const hasTeammate = !!teammatePart;

  let mergedAssets = selectedAssets;
  let showRealTechnical = true;

  if (hasTeammate) {
    if (isTechnicalCompleted) {
      mergedAssets = selectedAssets.length > 0 ? selectedAssets : defaultAssets;
    } else {
      // Technical section is pending, use default fallback assets
      mergedAssets = defaultAssets;
      showRealTechnical = false;
    }
  } else {
    // Executive is answering everything themselves
    mergedAssets = selectedAssets.length > 0 ? selectedAssets : defaultAssets;
  }

  // Map to structured SandboxProfile
  const profile = {
    email: session.email,
    persona: mapPersona(rawAnswers.title || rawAnswers.persona || ""),
    industry: mapIndustry(rawAnswers.industry || ""),
    companySize: mapCompanySize(rawAnswers.orgSize || rawAnswers.companySize || rawAnswers.company_size || ""),
    mainChallenge: mapMainChallenge(rawAnswers.mainGoal || rawAnswers.mainChallenge || rawAnswers.main_challenge || ""),
  };

  // If there's an amplitude progress stored, update its selectedAssets in the response
  if (amplitudeProgress) {
    amplitudeProgress.selectedAssets = mergedAssets;
  } else {
    amplitudeProgress = {
      stageIndex: 5,
      answers: {
        industry: rawAnswers.industry || "Technology",
        orgSize: rawAnswers.orgSize || "100-500",
        title: rawAnswers.title || "CISO",
        mainGoal: Array.isArray(rawAnswers.mainGoal) ? rawAnswers.mainGoal : ["Threat Detection"],
      },
      selectedAssets: mergedAssets,
      showDebrief: true,
    };
  }

  return NextResponse.json({
    success: true,
    profile,
    selectedAssets: mergedAssets,
    amplitudeProgress,
    technicalStatus: hasTeammate ? (isTechnicalCompleted ? "completed" : "pending") : "completed",
    teammateEmail: teammatePart?.invited_email || null,
    showRealTechnical,
  });
}
