import { NextResponse } from "next/server";
import { getWorkflowSummary } from "@/lib/founder-content-workflow-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getWorkflowSummary());
}
