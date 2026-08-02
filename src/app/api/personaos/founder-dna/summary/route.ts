import { NextResponse } from "next/server";
import { getFounderDNASummary } from "@/lib/founder-dna-profile";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getFounderDNASummary());
}
