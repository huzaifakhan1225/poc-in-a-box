import { NextRequest, NextResponse } from "next/server";
import { requireAdminTenant, getAccessibleTenants } from "@/lib/tenant";
import { signAdminToken, ADMIN_COOKIE, SESSION_MAX_AGE } from "@/lib/admin-auth";

// POST — switch the active tenant context for partners and agency admins.
// Reissues the JWT with activeTenantId set to the chosen tenant.
// Body: { tenantId: string }
export async function POST(req: NextRequest) {
  const admin = await requireAdminTenant(req);
  if ("response" in admin) return admin.response;

  if (admin.session.tenantType === "direct") {
    return NextResponse.json(
      { error: "Tenant switching is only available for partner and agency accounts" },
      { status: 400 }
    );
  }

  const { tenantId: targetId } = await req.json();
  if (!targetId) {
    return NextResponse.json({ error: "tenantId is required" }, { status: 400 });
  }

  // Allow switching back to own tenant
  if (targetId === admin.session.tenantId) {
    const token = await signAdminToken({
      sub: admin.session.sub,
      email: admin.session.email,
      tenantId: admin.session.tenantId,
      tenantSlug: admin.session.tenantSlug,
      tenantName: admin.session.tenantName,
      tenantType: admin.session.tenantType,
      role: admin.session.role,
    });

    const res = NextResponse.json({ success: true, activeTenant: null });
    res.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MAX_AGE,
      path: "/",
    });
    return res;
  }

  // Validate the target tenant is in the admin's accessible list
  const accessible = await getAccessibleTenants(admin.session);
  const target = accessible.find((t) => t.id === targetId);

  if (!target) {
    return NextResponse.json({ error: "Access denied to this tenant" }, { status: 403 });
  }

  const token = await signAdminToken({
    sub: admin.session.sub,
    email: admin.session.email,
    tenantId: admin.session.tenantId,
    tenantSlug: admin.session.tenantSlug,
    tenantName: admin.session.tenantName,
    tenantType: admin.session.tenantType,
    role: admin.session.role,
    activeTenantId: target.id,
    activeTenantSlug: target.slug,
    activeTenantName: target.name,
  });

  const res = NextResponse.json({
    success: true,
    activeTenant: { id: target.id, slug: target.slug, name: target.name },
  });

  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });

  return res;
}
