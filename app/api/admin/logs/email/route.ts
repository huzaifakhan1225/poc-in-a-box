import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdminTenant } from "@/lib/tenant";

// GET — list all admin email logs (owner only)
export async function GET(req: NextRequest) {
  const result = await requireAdminTenant(req, "owner");
  if ("response" in result) return result.response;

  const { data, error } = await supabase
    .from("admin_email_logs")
    .select("id, tenant_id, recipient_email, email_type, email_content, status, error_message, sent_at, tenants(name, slug)")
    .order("sent_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ logs: data || [] });
}
