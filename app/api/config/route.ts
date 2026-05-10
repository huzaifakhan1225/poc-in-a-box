import { NextRequest, NextResponse } from "next/server";
import { getAppConfig } from "@/lib/config";
import { requireTenant, withTenantCookie } from "@/lib/tenant";

// Public endpoint — returns all non-sensitive app config for client components
export async function GET(req: NextRequest) {
  const tenantResult = await requireTenant(req);
  if ("response" in tenantResult) return tenantResult.response;

  const config = await getAppConfig(tenantResult.tenant.id);
  return withTenantCookie(NextResponse.json({ ...config, tenant: tenantResult.tenant }, {
    headers: { "Cache-Control": "no-store" },
  }), tenantResult.tenant);
}
