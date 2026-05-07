import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// Public endpoint — returns enabled questions with their options
export async function GET() {
  const { data, error } = await supabase
    .from("onboarding_questions")
    .select(`
      id, question, subtitle, icon_name, display_order,
      onboarding_options ( id, value, label, description, display_order )
    `)
    .eq("enabled", true)
    .order("display_order", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const sorted = (data || []).map((q) => ({
    ...q,
    onboarding_options: [...(q.onboarding_options || [])].sort(
      (a, b) => a.display_order - b.display_order
    ),
  }));

  return NextResponse.json({ questions: sorted });
}
