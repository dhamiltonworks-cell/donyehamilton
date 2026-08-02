import { NextResponse } from "next/server";
import { getWeeklyObjectiveSummary } from "@/lib/weekly-founder-objective-system";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getWeeklyObjectiveSummary());
}
