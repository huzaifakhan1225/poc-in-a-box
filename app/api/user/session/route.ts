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
    .select("email, persona, industry, company_size, main_challenge, completed_at")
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

  const hasProfile = !!(lead.persona && lead.industry && lead.company_size && lead.main_challenge);

  return NextResponse.json({
    authenticated: true,
    completedAt: lead.completed_at,
    hasProfile,
    profile: hasProfile ? profile : null,
  });
}
