import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken, ADMIN_COOKIE } from "@/lib/admin-auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(ADMIN_COOKIE)?.value;

  // Protect admin pages (except login, change-password, forgot-password, reset-password)
  if (
    pathname.startsWith("/admin") &&
    pathname !== "/admin/login" &&
    pathname !== "/admin/forgot-password" &&
    pathname !== "/admin/reset-password"
  ) {
    const session = token ? await verifyAdminToken(token) : null;
    if (!session?.tenantId) {
      const res = NextResponse.redirect(new URL("/admin/login", req.url));
      res.cookies.delete(ADMIN_COOKIE);
      return res;
    }
    // Force password change before accessing any other admin page
    if (session.mustChangePassword && pathname !== "/admin/change-password") {
      return NextResponse.redirect(new URL("/admin/change-password", req.url));
    }
  }

  // Protect admin API routes (except login, seed, and change-password)
  if (
    pathname.startsWith("/api/admin") &&
    pathname !== "/api/admin/login" &&
    pathname !== "/api/admin/seed" &&
    pathname !== "/api/admin/change-password" &&
    pathname !== "/api/admin/forgot-password" &&
    pathname !== "/api/admin/reset-password"
  ) {
    const session = token ? await verifyAdminToken(token) : null;
    if (!session?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
