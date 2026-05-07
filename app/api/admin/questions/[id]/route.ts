import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { question, subtitle, icon_name, display_order, enabled } = body;

  const update: Record<string, unknown> = {};
  if (question !== undefined) update.question = question.trim();
  if (subtitle !== undefined) update.subtitle = subtitle.trim();
  if (icon_name !== undefined) update.icon_name = icon_name;
  if (display_order !== undefined) update.display_order = display_order;
  if (enabled !== undefined) update.enabled = enabled;

  const { data, error } = await supabase
    .from("onboarding_questions")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ question: data });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { error } = await supabase
    .from("onboarding_questions")
    .delete()
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
