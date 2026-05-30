import { SignJWT, jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.USER_JWT_SECRET || process.env.ADMIN_JWT_SECRET || "dev-secret-change-in-prod-min-32-chars!!"
);

export const USER_COOKIE = "user_session";
export const USER_SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface UserTokenPayload {
  sub: string; // lead id
  email: string;
  tenantId: string;
  tenantSlug?: string;
}

export async function signUserToken(payload: UserTokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${USER_SESSION_MAX_AGE}s`)
    .sign(SECRET);
}

export async function verifyUserToken(token: string): Promise<UserTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as UserTokenPayload;
  } catch {
    return null;
  }
}
