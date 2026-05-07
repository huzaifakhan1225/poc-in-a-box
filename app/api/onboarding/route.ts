import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { email, persona, industry, companySize, mainChallenge } = await req.json();

  try {
    const { error } = await supabase.from("leads").update({
      persona,
      industry,
      company_size: companySize,
      main_challenge: mainChallenge,
      completed_at: new Date().toISOString(),
    }).eq("email", email.toLowerCase());

    if (error) {
      console.error("Onboarding DB error:", error);
      return NextResponse.json({ error: "Failed to save onboarding data" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json({ error: "Failed to save onboarding data" }, { status: 500 });
  }
}
