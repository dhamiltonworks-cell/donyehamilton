import { NextResponse } from "next/server";
import { getVaultSummary } from "@/lib/founder-intelligence-vault";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getVaultSummary());
}
