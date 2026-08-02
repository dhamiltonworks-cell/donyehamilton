import { NextResponse } from "next/server";
import { getFounderReviewSummary } from "@/lib/founder-review-approval-system";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getFounderReviewSummary());
}
