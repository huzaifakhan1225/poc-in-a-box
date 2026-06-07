import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const { data: assessments, error } = await supabase
      .from("sizing_assessments")
      .select("*")
      .eq("lead_id", id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch sizing assessments error:", error);
      return NextResponse.json({ error: "Failed to fetch sizing assessments" }, { status: 500 });
    }

    return NextResponse.json({ assessments });
  } catch (err) {
    console.error("[Fetch sizing assessments exception]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
