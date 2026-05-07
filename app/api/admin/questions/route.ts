import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await supabase
    .from("onboarding_questions")
    .select(`
      id, question, subtitle, icon_name, display_order, enabled, created_at,
      onboarding_options ( id, value, label, description, display_order )
    `)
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

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { question, subtitle, icon_name, display_order } = body;

  if (!question?.trim()) {
    return NextResponse.json({ error: "Question text is required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("onboarding_questions")
    .insert({
      question: question.trim(),
      subtitle: subtitle?.trim() || "",
      icon_name: icon_name || "HelpCircle",
      display_order: display_order ?? 0,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ question: data }, { status: 201 });
}
