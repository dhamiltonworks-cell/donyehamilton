import { NextResponse } from "next/server";
import { getHermesFounderAssistantSummary } from "@/lib/hermes-founder-assistant";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getHermesFounderAssistantSummary());
}
