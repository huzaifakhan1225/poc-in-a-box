import { NextResponse } from "next/server";
import { getAppConfig } from "@/lib/config";

// Public endpoint — returns all non-sensitive app config for client components
export async function GET() {
  const config = await getAppConfig();
  return NextResponse.json(config, {
    headers: { "Cache-Control": "no-store" },
  });
}
