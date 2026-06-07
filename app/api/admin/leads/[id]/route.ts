import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { id } = await params;

  const { error } = await supabase
    .from("leads")
    .update({ is_deleted: 1 })
    .eq("id", id)
    .eq("tenant_id", admin.session.activeTenantId)
    .eq("is_deleted", 0);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
