import { SignJWT, jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.ADMIN_JWT_SECRET || "dev-secret-change-in-prod-min-32-chars!!"
);

export const ADMIN_COOKIE = "admin_session";
export const SESSION_MAX_AGE = 60 * 60 * 8; // 8 hours

export interface AdminTokenPayload {
  sub: string;
  email: string;
  tenantId: string;
  tenantSlug?: string;
  tenantName?: string;
  tenantType?: string;
  role: string;
  mustChangePassword?: boolean;
  // Set when a partner/agency admin is viewing a different tenant's context
  activeTenantId?: string;
  activeTenantSlug?: string;
  activeTenantName?: string;
}

export async function signAdminToken(payload: AdminTokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(SECRET);
}

export async function verifyAdminToken(
  token: string
): Promise<AdminTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as AdminTokenPayload;
  } catch {
    return null;
  }
}
