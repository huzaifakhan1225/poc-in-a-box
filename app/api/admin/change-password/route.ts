import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";
import {
  verifyAdminToken,
  signAdminToken,
  ADMIN_COOKIE,
  SESSION_MAX_AGE,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const session = token ? await verifyAdminToken(token) : null;

  if (!session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { oldPassword, newPassword, repeatPassword } = await req.json();

  if (!oldPassword || !newPassword || !repeatPassword) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  if (newPassword !== repeatPassword) {
    return NextResponse.json({ error: "New passwords do not match" }, { status: 400 });
  }

  if (newPassword.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }

  if (newPassword === "12345") {
    return NextResponse.json({ error: "Please choose a different password" }, { status: 400 });
  }

  const { data: admin } = await supabase
    .from("admins")
    .select("id, password_hash")
    .eq("id", session.sub)
    .single();

  if (!admin) {
    return NextResponse.json({ error: "Admin not found" }, { status: 404 });
  }

  const valid = await bcrypt.compare(oldPassword, admin.password_hash);
  if (!valid) {
    return NextResponse.json({ error: "Old password is incorrect" }, { status: 400 });
  }

  const password_hash = await bcrypt.hash(newPassword, 12);

  const { error } = await supabase
    .from("admins")
    .update({ password_hash })
    .eq("id", session.sub);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Issue a new token without mustChangePassword
  const newToken = await signAdminToken({
    sub: session.sub,
    email: session.email,
    tenantId: session.tenantId,
    tenantSlug: session.tenantSlug,
    tenantName: session.tenantName,
    tenantType: session.tenantType,
    role: session.role,
    mustChangePassword: false,
    activeTenantId: session.activeTenantId,
    activeTenantSlug: session.activeTenantSlug,
    activeTenantName: session.activeTenantName,
  });

  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_COOKIE, newToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });

  return res;
}
