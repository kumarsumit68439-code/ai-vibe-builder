import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getCredits, DAILY_LIMIT } from "@/lib/server-store";
import { getPlatformSupabase, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = (session.user as { id?: string }).id || session.user.email || "anon";
  let credits = getCredits(userId);
  let bonus = credits.bonus;

  if (isSupabaseConfigured()) {
    try {
      const sb = getPlatformSupabase()!;
      const { data } = await sb
        .from("credit_balance")
        .select("bonus, daily_remaining, daily_used, daily_date")
        .eq("user_id", userId)
        .maybeSingle();
      if (data) {
        bonus = data.bonus ?? bonus;
        if (data.daily_date === credits.date) {
          credits = {
            ...credits,
            remaining: data.daily_remaining ?? credits.remaining,
            used: data.daily_used ?? credits.used,
            bonus,
          };
        } else {
          credits = { ...credits, bonus };
        }
      }
    } catch {}
  }

  return NextResponse.json({
    remaining: credits.remaining,
    used: credits.used,
    bonus,
    total: credits.remaining + bonus,
    dailyLimit: DAILY_LIMIT,
    date: credits.date,
  });
}
