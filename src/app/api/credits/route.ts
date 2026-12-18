import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getCredits, DAILY_LIMIT } from "@/lib/server-store";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = (session.user as { id?: string }).id || session.user.email || "anon";
  const credits = getCredits(userId);
  return NextResponse.json({
    remaining: credits.remaining,
    used: credits.used,
    dailyLimit: DAILY_LIMIT,
    date: credits.date,
  });
}
