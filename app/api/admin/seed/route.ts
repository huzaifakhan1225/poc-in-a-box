import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { resolveTenantByHint } from "@/lib/tenant";

// One-time endpoint to create the first admin.
// Requires ADMIN_EMAIL, ADMIN_PASSWORD, and either DEFAULT_TENANT_ID or DEFAULT_TENANT_SLUG.
// Only works when no admins exist yet.
export async function POST() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const tenantHint =
    process.env.DEFAULT_TENANT_ID ||
    process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID ||
    process.env.DEFAULT_TENANT_SLUG ||
    process.env.NEXT_PUBLIC_DEFAULT_TENANT_SLUG;

  if (!email || !password || !tenantHint) {
    return NextResponse.json(
      { error: "ADMIN_EMAIL, ADMIN_PASSWORD, and DEFAULT_TENANT_ID or DEFAULT_TENANT_SLUG env vars are required" },
      { status: 400 }
    );
  }

  const tenant = await resolveTenantByHint(tenantHint);
  if (!tenant) {
    return NextResponse.json(
      { error: `Tenant not found for hint "${tenantHint}". Run the migration first.` },
      { status: 400 }
    );
  }

  const tenantId = tenant.id;

  const { count } = await supabase
    .from("admins")
    .select("*", { count: "exact", head: true });

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "An admin already exists. Use the admin panel to manage accounts." },
      { status: 409 }
    );
  }

  const password_hash = await bcrypt.hash(password, 12);

  const { error } = await supabase
    .from("admins")
    .insert({
      tenant_id: tenantId,
      email: email.toLowerCase(),
      password_hash,
      role_type: "owner",
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, message: `Admin created for ${email}` });
}
