import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: question_id } = await params;
  const body = await req.json();
  const { value, label, description, display_order } = body;

  if (!value?.trim() || !label?.trim()) {
    return NextResponse.json({ error: "Value and label are required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("onboarding_options")
    .insert({
      question_id,
      value: value.trim(),
      label: label.trim(),
      description: description?.trim() || "",
      display_order: display_order ?? 0,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ option: data }, { status: 201 });
}
