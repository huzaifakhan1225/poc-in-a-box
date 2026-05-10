import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

// [id] = the partner tenant being granted/revoked access

// GET — list tenants a partner can access
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  const { id: partnerTenantId } = await params;

  const { data, error } = await supabase
    .from("partner_tenant_access")
    .select("target:target_tenant_id(id, slug, name, type), granted_at")
    .eq("partner_tenant_id", partnerTenantId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ access: data || [] });
}

// POST — grant a partner tenant access to a target tenant
// Body: { targetTenantId: string }
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "owner");
  if ("response" in admin) return admin.response;

  const { id: partnerTenantId } = await params;
  const { targetTenantId } = await req.json();

  if (!targetTenantId) {
    return NextResponse.json({ error: "targetTenantId is required" }, { status: 400 });
  }

  // Validate the partner tenant exists and is of type 'partner'
  const { data: partner } = await supabase
    .from("tenants")
    .select("id, type")
    .eq("id", partnerTenantId)
    .single();

  if (!partner) return NextResponse.json({ error: "Partner tenant not found" }, { status: 404 });
  if (partner.type !== "partner") {
    return NextResponse.json({ error: "Target tenant is not of type 'partner'" }, { status: 400 });
  }

  const { error } = await supabase
    .from("partner_tenant_access")
    .insert({ partner_tenant_id: partnerTenantId, target_tenant_id: targetTenantId });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true }, { status: 201 });
}

// DELETE — revoke a partner's access to a target tenant
// Body: { targetTenantId: string }
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "owner");
  if ("response" in admin) return admin.response;

  const { id: partnerTenantId } = await params;
  const { targetTenantId } = await req.json();

  if (!targetTenantId) {
    return NextResponse.json({ error: "targetTenantId is required" }, { status: 400 });
  }

  const { error } = await supabase
    .from("partner_tenant_access")
    .delete()
    .eq("partner_tenant_id", partnerTenantId)
    .eq("target_tenant_id", targetTenantId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
