import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireTenant, withTenantCookie } from "@/lib/tenant";

// Public endpoint — returns enabled questions with their options
export async function GET(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { data, error } = await supabase
    .from("onboarding_questions")
    .select(`
      id, question, subtitle, icon_name, display_order,
      onboarding_options ( id, value, label, description, display_order )
    `)
    .eq("tenant_id", tenant.id)
    .eq("enabled", true)
    .order("display_order", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const sorted = (data || []).map((q) => ({
    ...q,
    onboarding_options: [...(q.onboarding_options || [])].sort(
      (a, b) => a.display_order - b.display_order
    ),
  }));

  return withTenantCookie(NextResponse.json({ questions: sorted, tenant }), tenant);
}
