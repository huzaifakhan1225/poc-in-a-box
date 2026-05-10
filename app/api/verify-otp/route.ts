import { NextRequest, NextResponse } from "next/server";
import { verifyOTP } from "@/lib/otp-store";
import { supabase } from "@/lib/supabase";
import { requireTenant, withTenantCookie } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { email, code } = await req.json();

  if (!email || !code) {
    return NextResponse.json({ error: "Email and code required" }, { status: 400 });
  }

  const valid = verifyOTP(email, code.trim(), tenant.id);
  if (!valid) {
    return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 });
  }

  await supabase.from("leads").update({
    otp_verified_at: new Date().toISOString(),
  }).eq("tenant_id", tenant.id).eq("email", email.toLowerCase());

  return withTenantCookie(NextResponse.json({ success: true, tenant }), tenant);
}
