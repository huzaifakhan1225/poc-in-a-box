import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  const { data, error } = await supabase
    .from("leads")
    .select("id, email, persona, industry, company_size, main_challenge, otp_verified_at, completed_at, created_at")
    .eq("tenant_id", admin.session.activeTenantId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ leads: data || [], tenant: { id: admin.session.activeTenantId, slug: admin.session.tenantSlug, name: admin.session.tenantName } });
}
