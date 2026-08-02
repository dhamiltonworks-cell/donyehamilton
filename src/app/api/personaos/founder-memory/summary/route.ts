import { NextResponse } from "next/server";
import { getFounderMemorySummary } from "@/lib/founder-memory-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getFounderMemorySummary());
}
