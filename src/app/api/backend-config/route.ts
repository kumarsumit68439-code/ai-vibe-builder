import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserSecrets, setUserSecrets } from "@/lib/server-store";
import type { BackendConfig } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id?: string }).id || session.user.email || "anon";
  const secrets = getUserSecrets(userId);
  return NextResponse.json({
    backendType: secrets.backend?.type || "none",
    hasGeminiKey: !!secrets.geminiKey,
    geminiModel: secrets.geminiModel || "gemini-2.0-flash",
    provider: secrets.provider || "gemini",
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id?: string }).id || session.user.email || "anon";
  const body = await req.json();
  if (body.backend) setUserSecrets(userId, { backend: body.backend as BackendConfig });
  if (typeof body.geminiKey === "string") setUserSecrets(userId, { geminiKey: body.geminiKey });
  if (typeof body.geminiModel === "string") setUserSecrets(userId, { geminiModel: body.geminiModel });
  if (typeof body.provider === "string") setUserSecrets(userId, { provider: body.provider });
  return NextResponse.json({ ok: true });
}
