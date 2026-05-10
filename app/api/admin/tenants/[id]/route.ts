import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant, normalizeTenantType } from "@/lib/tenant";

type Params = { params: Promise<{ id: string }> };

// GET — fetch a single tenant (must be accessible to this admin)
export async function GET(req: NextRequest, { params }: Params) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  const { id } = await params;

  const { data, error } = await supabase
    .from("tenants")
    .select("id, slug, name, type, parent_tenant_id, created_at")
    .eq("id", id)
    .single();

  if (error || !data) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

  // Ensure the admin can see this tenant
  const isOwn = data.id === admin.session.tenantId;
  const isSubTenant = data.parent_tenant_id === admin.session.tenantId;
  if (!isOwn && !isSubTenant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ tenant: data });
}

// PUT — update tenant name/type (owner only)
export async function PUT(req: NextRequest, { params }: Params) {
  const admin = await requireAdminTenant(req, "owner");
  if ("response" in admin) return admin.response;

  const { id } = await params;
  const body = await req.json();

  const update: Record<string, unknown> = {};
  if (body.name !== undefined) update.name = body.name.trim();
  if (body.type !== undefined) update.type = normalizeTenantType(body.type);

  const { data, error } = await supabase
    .from("tenants")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ tenant: data });
}

// DELETE — remove a tenant (owner only, cannot delete own tenant)
export async function DELETE(req: NextRequest, { params }: Params) {
  const admin = await requireAdminTenant(req, "owner");
  if ("response" in admin) return admin.response;

  const { id } = await params;

  if (id === admin.session.tenantId) {
    return NextResponse.json({ error: "Cannot delete your own tenant" }, { status: 400 });
  }

  const { error } = await supabase.from("tenants").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
