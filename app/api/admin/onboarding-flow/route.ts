import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

// GET — fetch the active flow for the tenant (admin/owner only)
export async function GET(req: NextRequest) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { data, error } = await supabase
    .from("onboarding_flows")
    .select("id, name, steps, updated_at")
    .eq("tenant_id", admin.session.activeTenantId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ flow: data ?? null });
}

// PUT — upsert the flow (admin/owner only)
export async function PUT(req: NextRequest) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { name = "Default Flow", steps = [] } = await req.json();

  // Try to find existing flow first
  const { data: existing } = await supabase
    .from("onboarding_flows")
    .select("id")
    .eq("tenant_id", admin.session.activeTenantId)
    .limit(1)
    .maybeSingle();

  let result;
  if (existing?.id) {
    const { data, error } = await supabase
      .from("onboarding_flows")
      .update({ name, steps, updated_at: new Date().toISOString() })
      .eq("id", existing.id)
      .select("id, name, steps, updated_at")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    result = data;
  } else {
    const { data, error } = await supabase
      .from("onboarding_flows")
      .insert({ tenant_id: admin.session.activeTenantId, name, steps })
      .select("id, name, steps, updated_at")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    result = data;
  }

  return NextResponse.json({ flow: result });
}
