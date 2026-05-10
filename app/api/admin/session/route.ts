import { NextRequest, NextResponse } from "next/server";
import { requireAdminTenant } from "@/lib/tenant";

// GET — returns the current admin's session info (role, email, tenant)
export async function GET(req: NextRequest) {
  const result = await requireAdminTenant(req);
  if ("response" in result) return result.response;

  const { session } = result;
  return NextResponse.json({
    sub: session.sub,
    email: session.email,
    role: session.role,
    tenantId: session.tenantId,
    tenantName: session.tenantName,
    tenantType: session.tenantType,
  });
}
