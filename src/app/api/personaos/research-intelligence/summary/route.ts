import { NextResponse } from "next/server";
import { getResearchIntelligenceSummary } from "@/lib/research-intelligence-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getResearchIntelligenceSummary());
}
