import { NextResponse } from "next/server";
import { getNewsIntelligenceSummary } from "@/lib/news-intelligence-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getNewsIntelligenceSummary());
}
