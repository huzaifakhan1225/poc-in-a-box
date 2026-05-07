import { NextRequest, NextResponse } from "next/server";
import { verifyOTP } from "@/lib/otp-store";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { email, code } = await req.json();

  if (!email || !code) {
    return NextResponse.json({ error: "Email and code required" }, { status: 400 });
  }

  const valid = verifyOTP(email, code.trim());
  if (!valid) {
    return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 });
  }

  await supabase.from("leads").update({
    otp_verified_at: new Date().toISOString(),
  }).eq("email", email.toLowerCase());

  return NextResponse.json({ success: true });
}
