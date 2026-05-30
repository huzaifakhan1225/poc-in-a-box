import { NextRequest, NextResponse } from "next/server";
import { verifyOTP } from "@/lib/otp-store";
import { supabase } from "@/lib/supabase";
import { requireTenant, withTenantCookie } from "@/lib/tenant";
import { signUserToken, USER_COOKIE, USER_SESSION_MAX_AGE } from "@/lib/user-auth";

export async function POST(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;
  const { tenant } = tenantResult;

  const { email, code } = await req.json();
  const normalizedEmail = String(email ?? "").toLowerCase().trim();

  if (!normalizedEmail || !code) {
    return NextResponse.json({ error: "Email and code required" }, { status: 400 });
  }

  const valid = verifyOTP(normalizedEmail, code.trim(), tenant.id);
  if (!valid) {
    return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 });
  }

  const { data: lead } = await supabase
    .from("leads")
    .select("id, email, persona, industry, company_size, main_challenge, completed_at")
    .eq("tenant_id", tenant.id)
    .eq("email", normalizedEmail)
    .single();

  await supabase.from("leads").update({
    otp_verified_at: new Date().toISOString(),
  }).eq("tenant_id", tenant.id).eq("email", normalizedEmail);

  let hasPendingJourney = false;
  let hasCompletedJourney = false;

  if (lead?.id) {
    const { data: assignments } = await supabase
      .from("journey_assignments")
      .select("completed_at")
      .eq("lead_id", lead.id);

    hasPendingJourney = (assignments ?? []).some((assignment) => !assignment.completed_at);
    hasCompletedJourney = (assignments ?? []).some((assignment) => !!assignment.completed_at);
  }

  const isReturning = !hasPendingJourney && !!(lead?.completed_at || hasCompletedJourney);

  // Issue a user session JWT
  const token = await signUserToken({
    sub: lead?.id ?? "",
    email: normalizedEmail,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
  });

  const res = NextResponse.json({
    success: true,
    tenant,
    isReturning,
    // Provide DB profile for returning users so the dashboard can restore it
    profile: isReturning ? {
      email: normalizedEmail,
      persona: lead?.persona ?? "",
      industry: lead?.industry ?? "",
      companySize: lead?.company_size ?? "",
      mainChallenge: lead?.main_challenge ?? "",
    } : null,
  });

  res.cookies.set(USER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: USER_SESSION_MAX_AGE,
    path: "/",
  });

  return withTenantCookie(res, tenant);
}
