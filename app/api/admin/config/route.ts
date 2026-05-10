import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  const { data, error } = await supabase
    .from("app_config")
    .select("key, value")
    .eq("tenant_id", admin.session.activeTenantId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const config = Object.fromEntries((data || []).map((r) => [r.key, r.value]));
  return NextResponse.json({ config, tenant: { id: admin.session.activeTenantId, slug: admin.session.activeTenantSlug, name: admin.session.activeTenantName } });
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const body = await req.json();
  const { key, value } = body;

  if (!key) {
    return NextResponse.json({ error: "Config key is required" }, { status: 400 });
  }

  const { error } = await supabase
    .from("app_config")
    .upsert(
      { tenant_id: admin.session.activeTenantId, key, value, updated_at: new Date().toISOString() },
      { onConflict: "tenant_id,key" }
    );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
