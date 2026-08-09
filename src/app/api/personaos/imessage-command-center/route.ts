import { NextResponse } from "next/server";
import {
  executePersonaOSCommand,
  formatPersonaOSCommandResponse,
  listPersonaOSCommands,
} from "@/lib/personaos-imessage-command-center";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ commands: listPersonaOSCommands() });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const message = typeof body.message === "string" ? body.message : "";
  if (!message.trim()) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }

  const result = executePersonaOSCommand(message, body.context || {});
  return NextResponse.json({
    ...result,
    text: formatPersonaOSCommandResponse(result),
  });
}
