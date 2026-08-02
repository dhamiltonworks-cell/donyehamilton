import { NextResponse } from "next/server";
import { getDraftGenerationSummary } from "@/lib/draft-generation-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getDraftGenerationSummary());
}
