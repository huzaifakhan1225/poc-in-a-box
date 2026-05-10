import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { id } = await params;
  const body = await req.json();
  const { question, subtitle, icon_name, display_order, enabled } = body;

  const update: Record<string, unknown> = {};
  if (question !== undefined) update.question = question.trim();
  if (subtitle !== undefined) update.subtitle = subtitle.trim();
  if (icon_name !== undefined) update.icon_name = icon_name;
  if (display_order !== undefined) update.display_order = display_order;
  if (enabled !== undefined) update.enabled = enabled;

  const { data, error } = await supabase
    .from("onboarding_questions")
    .update(update)
    .eq("tenant_id", admin.session.activeTenantId)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ question: data });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { id } = await params;

  const { error } = await supabase
    .from("onboarding_questions")
    .delete()
    .eq("tenant_id", admin.session.activeTenantId)
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
