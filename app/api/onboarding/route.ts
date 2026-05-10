import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant, withTenantCookie } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { email, persona, industry, companySize, mainChallenge } = await req.json();

  try {
    const { error } = await supabase.from("leads").update({
      persona,
      industry,
      company_size: companySize,
      main_challenge: mainChallenge,
      completed_at: new Date().toISOString(),
    }).eq("tenant_id", tenant.id).eq("email", email.toLowerCase());

    if (error) {
      console.error("Onboarding DB error:", error);
      return NextResponse.json({ error: "Failed to save onboarding data" }, { status: 500 });
    }

    return withTenantCookie(NextResponse.json({ success: true, tenant }), tenant);
  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json({ error: "Failed to save onboarding data" }, { status: 500 });
  }
}
