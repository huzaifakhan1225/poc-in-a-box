import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant, getAccessibleTenants, normalizeTenantType } from "@/lib/tenant";

// GET — list tenants
//   direct owner  → all tenants in the system (platform admin view)
//   agency owner  → sub-tenants
//   partner       → tenants from partner_tenant_access
export async function GET(req: NextRequest) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  if (admin.session.tenantType === "direct" && admin.session.role === "owner") {
    const { data, error } = await supabase
      .from("tenants")
      .select("id, slug, name, type, parent_tenant_id, created_at")
      .order("created_at", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({
      tenants: data || [],
      ownTenantId: admin.session.tenantId,
    });
  }

  const tenants = await getAccessibleTenants(admin.session);
  return NextResponse.json({
    tenants,
    ownTenantId: admin.session.tenantId,
  });
}

// POST — create a new tenant (owner only)
export async function POST(req: NextRequest) {
  const admin = await requireAdminTenant(req, "owner");
  if ("response" in admin) return admin.response;

  const { slug, name, type = "direct" } = await req.json();

  if (!slug?.trim() || !name?.trim()) {
    return NextResponse.json({ error: "slug and name are required" }, { status: 400 });
  }

  const tenantType = normalizeTenantType(type);
  const parentTenantId =
    admin.session.tenantType === "agency" ? admin.session.tenantId : undefined;

  const { data, error } = await supabase
    .from("tenants")
    .insert({
      slug: slug.trim().toLowerCase(),
      name: name.trim(),
      type: tenantType,
      ...(parentTenantId && { parent_tenant_id: parentTenantId }),
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ tenant: data }, { status: 201 });
}
