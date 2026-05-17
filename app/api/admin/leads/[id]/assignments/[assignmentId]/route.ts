import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; assignmentId: string }> }
) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { id: leadId, assignmentId } = await params;

  // Verify the assignment belongs to a lead in this tenant
  const { data: assignment } = await supabase
    .from("journey_assignments")
    .select("id, tenant_id")
    .eq("id", assignmentId)
    .eq("lead_id", leadId)
    .eq("tenant_id", admin.session.activeTenantId)
    .single();

  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  }

  const { error } = await supabase
    .from("journey_assignments")
    .delete()
    .eq("id", assignmentId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
