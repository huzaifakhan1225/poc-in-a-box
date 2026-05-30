import { NextResponse } from "next/server";
import { USER_COOKIE } from "@/lib/user-auth";
import { TENANT_COOKIE } from "@/lib/tenant";

export async function POST() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete(USER_COOKIE);
  res.cookies.delete(TENANT_COOKIE);
  return res;
}
