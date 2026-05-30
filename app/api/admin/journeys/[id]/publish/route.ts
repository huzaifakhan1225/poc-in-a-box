import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminTenant(req, "admin");
  if ("response" in admin) return admin.response;

  const { id } = await params;

  const { data: journey, error: fetchError } = await supabase
    .from("onboarding_flows")
    .select("id, status, steps")
    .eq("id", id)
    .eq("tenant_id", admin.session.activeTenantId)
    .eq("is_deleted", 0)
    .single();

  if (fetchError || !journey) {
    return NextResponse.json({ error: "Journey not found" }, { status: 404 });
  }

  const steps = Array.isArray(journey.steps) ? journey.steps : [];
  const isPublishing = journey.status === "draft";

  if (isPublishing && steps.length === 0) {
    return NextResponse.json({ error: "Cannot publish a journey with no steps" }, { status: 400 });
  }

  const newStatus = isPublishing ? "published" : "draft";

  // When publishing, unpublish all other journeys for this tenant first (one active at a time)
  if (isPublishing) {
    await supabase
      .from("onboarding_flows")
      .update({ status: "draft", updated_at: new Date().toISOString() })
      .eq("tenant_id", admin.session.activeTenantId)
      .eq("status", "published")
      .neq("id", id);
  }

  const { error: updateError } = await supabase
    .from("onboarding_flows")
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  return NextResponse.json({ status: newStatus });
}
