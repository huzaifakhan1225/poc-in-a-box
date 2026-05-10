import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant, normalizeTenantRole } from "@/lib/tenant";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminTenant(req, "owner");
  if ("response" in admin) return admin.response;

  const { id } = await params;
  const { role_type } = await req.json();

  if (!role_type) {
    return NextResponse.json({ error: "role_type is required" }, { status: 400 });
  }

  const role = normalizeTenantRole(role_type);

  const { data, error } = await supabase
    .from("admins")
    .update({ role_type: role })
    .eq("id", id)
    .eq("tenant_id", admin.session.activeTenantId)
    .select("id, email, role_type, created_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ admin: data });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminTenant(req, "owner");
  if ("response" in admin) return admin.response;

  const { id } = await params;

  if (id === admin.session.sub) {
    return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 });
  }

  const { error } = await supabase
    .from("admins")
    .delete()
    .eq("id", id)
    .eq("tenant_id", admin.session.activeTenantId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
