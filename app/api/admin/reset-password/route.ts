import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { token, newPassword, repeatPassword } = await req.json();

  if (!token || !newPassword || !repeatPassword) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  if (newPassword.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }

  if (newPassword === "12345") {
    return NextResponse.json({ error: "Please choose a different password" }, { status: 400 });
  }

  if (newPassword !== repeatPassword) {
    return NextResponse.json({ error: "Passwords do not match" }, { status: 400 });
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const { data: admins } = await supabase
    .from("admins")
    .select("id, reset_token_expires_at")
    .eq("reset_token", tokenHash)
    .limit(1);

  const admin = admins?.[0];

  if (!admin) {
    return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 });
  }

  if (!admin.reset_token_expires_at || new Date(admin.reset_token_expires_at) < new Date()) {
    return NextResponse.json({ error: "Reset link has expired" }, { status: 400 });
  }

  const password_hash = await bcrypt.hash(newPassword, 12);

  const { error } = await supabase
    .from("admins")
    .update({
      password_hash,
      reset_token: null,
      reset_token_expires_at: null,
    })
    .eq("id", admin.id);

  if (error) {
    return NextResponse.json({ error: "Failed to update password" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
