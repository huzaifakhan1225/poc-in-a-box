import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; optionId: string }> }
) {
  const { optionId } = await params;
  const body = await req.json();
  const { value, label, description, display_order } = body;

  const update: Record<string, unknown> = {};
  if (value !== undefined) update.value = value.trim();
  if (label !== undefined) update.label = label.trim();
  if (description !== undefined) update.description = description.trim();
  if (display_order !== undefined) update.display_order = display_order;

  const { data, error } = await supabase
    .from("onboarding_options")
    .update(update)
    .eq("id", optionId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ option: data });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; optionId: string }> }
) {
  const { optionId } = await params;

  const { error } = await supabase
    .from("onboarding_options")
    .delete()
    .eq("id", optionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
