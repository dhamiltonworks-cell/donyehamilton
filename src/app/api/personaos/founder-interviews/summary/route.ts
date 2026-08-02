import { NextResponse } from "next/server";
import { getFounderInterviewSummary } from "@/lib/founder-interview-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getFounderInterviewSummary());
}
