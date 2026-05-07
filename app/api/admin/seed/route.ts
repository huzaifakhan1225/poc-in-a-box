import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";

// One-time endpoint to create the first admin.
// Requires ADMIN_EMAIL and ADMIN_PASSWORD env vars.
// Only works when no admins exist yet.
export async function POST() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    return NextResponse.json(
      { error: "ADMIN_EMAIL and ADMIN_PASSWORD env vars are required" },
      { status: 400 }
    );
  }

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
    .insert({ email: email.toLowerCase(), password_hash });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, message: `Admin created for ${email}` });
}
