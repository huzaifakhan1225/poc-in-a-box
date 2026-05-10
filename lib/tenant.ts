import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken, ADMIN_COOKIE } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

export const TENANT_COOKIE = "cognna_tenant";

export type TenantRole =
  | "owner"
  | "admin"
  | "security_manager"
  | "analyst"
  | "viewer";

export type TenantType = "direct" | "agency" | "partner";

export interface TenantContext {
  id: string;
  slug?: string;
  name?: string;
  type?: TenantType;
  parentTenantId?: string;
}

export interface AdminTenantSession {
  sub: string;
  email: string;
  // Admin's own tenant (never changes after login)
  tenantId: string;
  tenantSlug?: string;
  tenantName?: string;
  tenantType: TenantType;
  role: TenantRole;
  // Active data context — equals tenantId for direct tenants,
  // may differ for partners/agencies that have switched tenant context
  activeTenantId: string;
  activeTenantSlug?: string;
  activeTenantName?: string;
}

const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID || process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID;
const DEFAULT_TENANT_SLUG =
  process.env.DEFAULT_TENANT_SLUG || process.env.NEXT_PUBLIC_DEFAULT_TENANT_SLUG;

const ROLE_RANK: Record<TenantRole, number> = {
  owner: 50,
  admin: 40,
  security_manager: 30,
  analyst: 20,
  viewer: 10,
};

export function normalizeTenantRole(role: unknown): TenantRole {
  if (
    role === "owner" ||
    role === "admin" ||
    role === "security_manager" ||
    role === "analyst" ||
    role === "viewer"
  ) {
    return role;
  }
  return "viewer";
}

export function normalizeTenantType(type: unknown): TenantType {
  if (type === "direct" || type === "agency" || type === "partner") return type;
  return "direct";
}

export function hasTenantRole(role: TenantRole, minimumRole: TenantRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minimumRole];
}

function tenantSlugFromHost(req: NextRequest): string | null {
  const host = req.headers.get("host")?.split(":")[0] || "";
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN;

  if (!host || host === "localhost" || host === "127.0.0.1") return null;
  if (rootDomain && host.endsWith(`.${rootDomain}`)) {
    return host.replace(`.${rootDomain}`, "");
  }
  return null;
}

export function getTenantHint(req: NextRequest): string | null {
  return (
    req.nextUrl.searchParams.get("tenant") ||
    req.headers.get("x-tenant-id") ||
    req.headers.get("x-tenant-slug") ||
    req.cookies.get(TENANT_COOKIE)?.value ||
    tenantSlugFromHost(req) ||
    DEFAULT_TENANT_SLUG ||
    DEFAULT_TENANT_ID ||
    null
  );
}

export async function resolveTenant(req: NextRequest): Promise<TenantContext | null> {
  const hint = getTenantHint(req);
  return resolveTenantByHint(hint);
}

export async function resolveTenantByHint(hint: string | null): Promise<TenantContext | null> {
  if (!hint) return null;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(hint);

  const base = supabase.from("tenants").select("id, slug, name, type, parent_tenant_id");
  const { data, error } = await (isUuid ? base.eq("id", hint) : base.eq("slug", hint)).single();

  if (error || !data) return null;

  return {
    id: data.id,
    slug: data.slug,
    name: data.name,
    type: normalizeTenantType(data.type),
    parentTenantId: data.parent_tenant_id,
  };
}

export function withTenantCookie<T>(
  response: NextResponse<T>,
  tenant: TenantContext
): NextResponse<T> {
  response.cookies.set(TENANT_COOKIE, tenant.slug || tenant.id, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export function tenantRequiredResponse() {
  return NextResponse.json(
    { error: "Tenant context required. Provide ?tenant=<slug> or configure a default tenant." },
    { status: 400 }
  );
}

export async function requireTenant(req: NextRequest): Promise<
  | { tenant: TenantContext }
  | { response: NextResponse }
> {
  const tenant = await resolveTenant(req);
  if (!tenant) return { response: tenantRequiredResponse() };
  return { tenant };
}

export async function requireAdminTenant(
  req: NextRequest,
  minimumRole: TenantRole = "viewer"
): Promise<{ session: AdminTenantSession } | { response: NextResponse }> {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const payload = token ? await verifyAdminToken(token) : null;

  if (!payload?.tenantId) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const session: AdminTenantSession = {
    sub: payload.sub,
    email: payload.email,
    tenantId: payload.tenantId,
    tenantSlug: payload.tenantSlug,
    tenantName: payload.tenantName,
    tenantType: normalizeTenantType(payload.tenantType),
    role: normalizeTenantRole(payload.role),
    activeTenantId: payload.activeTenantId ?? payload.tenantId,
    activeTenantSlug: payload.activeTenantSlug ?? payload.tenantSlug,
    activeTenantName: payload.activeTenantName ?? payload.tenantName,
  };

  if (!hasTenantRole(session.role, minimumRole)) {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { session };
}

// Returns the list of tenants an admin can switch into based on their tenant type:
//   partner → tenants from partner_tenant_access
//   agency  → sub-tenants (parent_tenant_id = their tenantId)
//   direct  → just themselves
export async function getAccessibleTenants(session: AdminTenantSession): Promise<TenantContext[]> {
  if (session.tenantType === "partner") {
    const { data } = await supabase
      .from("partner_tenant_access")
      .select("target:target_tenant_id(id, slug, name, type, parent_tenant_id)")
      .eq("partner_tenant_id", session.tenantId);

    return ((data || []) as unknown as { target: TenantContext }[])
      .map((r) => r.target)
      .filter(Boolean);
  }

  if (session.tenantType === "agency") {
    const { data } = await supabase
      .from("tenants")
      .select("id, slug, name, type, parent_tenant_id")
      .eq("parent_tenant_id", session.tenantId);

    return (data || []).map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      type: normalizeTenantType(t.type),
      parentTenantId: t.parent_tenant_id,
    }));
  }

  return [{
    id: session.tenantId,
    slug: session.tenantSlug,
    name: session.tenantName,
    type: session.tenantType,
  }];
}
