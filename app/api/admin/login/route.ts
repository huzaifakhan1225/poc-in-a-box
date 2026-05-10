import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { signAdminToken, ADMIN_COOKIE, SESSION_MAX_AGE } from "@/lib/admin-auth";
import {
  getTenantHint,
  resolveTenantByHint,
  withTenantCookie,
  normalizeTenantRole,
  normalizeTenantType,
  getAccessibleTenants,
} from "@/lib/tenant";

export async function POST(req: NextRequest) {
  const { email, password, tenant: tenantHint } = await req.json();

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password required" }, { status: 400 });
  }

  const tenant = await resolveTenantByHint(tenantHint || getTenantHint(req));

  if (!tenant) {
    return NextResponse.json(
      { error: "Tenant context required. Provide tenant slug or configure a default tenant." },
      { status: 400 }
    );
  }

  const { data: admin } = await supabase
    .from("admins")
    .select("id, email, password_hash, tenant_id, role_type")
    .eq("tenant_id", tenant.id)
    .eq("email", email.toLowerCase())
    .single();

  if (!admin) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const mustChangePassword = password === "12345";
  const role = normalizeTenantRole(admin.role_type);
  const tenantType = normalizeTenantType(tenant.type);

  const token = await signAdminToken({
    sub: admin.id,
    email: admin.email,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    tenantName: tenant.name,
    tenantType,
    role,
    mustChangePassword,
  });

  const session = {
    sub: admin.id,
    email: admin.email,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    tenantName: tenant.name,
    tenantType,
    role,
    activeTenantId: tenant.id,
  };

  // Partners and agencies need to pick a tenant before entering the admin panel
  const needsTenantSelection = tenantType === "partner" || tenantType === "agency";
  const accessibleTenants = needsTenantSelection
    ? await getAccessibleTenants(session)
    : [];

  const res = NextResponse.json({
    success: true,
    tenantType,
    needsTenantSelection,
    mustChangePassword,
    ...(needsTenantSelection && { tenants: accessibleTenants }),
  });

  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });

  return withTenantCookie(res, tenant);
}
