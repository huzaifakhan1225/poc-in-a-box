import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "viewer");
  if ("response" in admin) return admin.response;

  const { id } = await params;

  const { data, error } = await supabase
    .from("onboarding_flows")
    .select("id, name, description, status, template_type, steps, created_at, updated_at")
    .eq("id", id)
    .eq("tenant_id", admin.session.activeTenantId)
    .eq("is_deleted", 0)
    .single();

  if (error || !data) return NextResponse.json({ error: "Journey not found" }, { status: 404 });

  return NextResponse.json({ journey: data });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { id } = await params;
  const body = await req.json();
  const patch: Record<string, unknown> = {};

  if (body.name !== undefined) patch.name = body.name;
  if (body.description !== undefined) patch.description = body.description;
  if (body.steps !== undefined) patch.steps = body.steps;
  patch.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from("onboarding_flows")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", admin.session.activeTenantId)
    .select("id, name, description, status, template_type, steps, updated_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "A journey with this name already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ journey: data });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { id } = await params;

  const { error } = await supabase
    .from("onboarding_flows")
    .update({ is_deleted: 1, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("tenant_id", admin.session.activeTenantId)
    .eq("is_deleted", 0);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
