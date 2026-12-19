import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPlatformSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  getOrCreateReferralCode,
  claimReferral,
  getCredits,
  addBonusCredits,
  REFERRAL_REWARD,
  DAILY_LIMIT,
} from "@/lib/server-store";
import { v4 as uuidv4 } from "uuid";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const userId = (session.user as { id?: string }).id || session.user.email || "";

  let code = getOrCreateReferralCode(userId);
  let referredCount = 0;
  let claimed = false;

  if (isSupabaseConfigured()) {
    const sb = getPlatformSupabase()!;
    const { data: bal } = await sb
      .from("credit_balance")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (bal?.referral_code) code = bal.referral_code;
    else {
      await sb.from("credit_balance").upsert({
        user_id: userId,
        referral_code: code,
        bonus: bal?.bonus || 0,
        daily_date: new Date().toISOString().slice(0, 10),
        daily_remaining: bal?.daily_remaining ?? DAILY_LIMIT,
        daily_used: bal?.daily_used ?? 0,
        updated_at: new Date().toISOString(),
      });
    }
    const { count } = await sb
      .from("referral_claims")
      .select("*", { count: "exact", head: true })
      .eq("referrer_user_id", userId);
    referredCount = count || 0;
    const { data: selfClaim } = await sb
      .from("referral_claims")
      .select("id")
      .eq("referred_user_id", userId)
      .maybeSingle();
    claimed = !!selfClaim;
  }

  const credits = getCredits(userId);
  return NextResponse.json({
    code,
    referralReward: REFERRAL_REWARD,
    referredCount,
    alreadyClaimed: claimed,
    credits: {
      remaining: credits.remaining,
      used: credits.used,
      bonus: credits.bonus,
      total: credits.remaining + credits.bonus,
      dailyLimit: DAILY_LIMIT,
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const userId = (session.user as { id?: string }).id || session.user.email || "";
  const { code } = await req.json();
  if (!code || typeof code !== "string") {
    return NextResponse.json({ error: "Referral code required" }, { status: 400 });
  }

  const normalized = code.trim().toUpperCase();

  if (isSupabaseConfigured()) {
    const sb = getPlatformSupabase()!;
    const { data: existing } = await sb
      .from("referral_claims")
      .select("id")
      .eq("referred_user_id", userId)
      .maybeSingle();
    if (existing) {
      return NextResponse.json({ error: "Already claimed a referral" }, { status: 400 });
    }

    const { data: referrer } = await sb
      .from("credit_balance")
      .select("user_id, bonus")
      .eq("referral_code", normalized)
      .maybeSingle();

    if (!referrer) {
      const mem = claimReferral(userId, normalized);
      if (!mem.ok) return NextResponse.json({ error: mem.error }, { status: 400 });
      return NextResponse.json({
        ok: true,
        creditsAwarded: REFERRAL_REWARD,
        credits: {
          remaining: mem.credits!.remaining,
          bonus: mem.credits!.bonus,
          total: mem.credits!.remaining + mem.credits!.bonus,
        },
      });
    }
    if (referrer.user_id === userId) {
      return NextResponse.json({ error: "Cannot use your own code" }, { status: 400 });
    }

    await sb.from("referral_claims").insert({
      id: uuidv4(),
      referrer_user_id: referrer.user_id,
      referred_user_id: userId,
      credits_awarded: REFERRAL_REWARD,
    });

    const refBonus = (referrer.bonus || 0) + REFERRAL_REWARD;
    await sb.from("credit_balance").upsert({
      user_id: referrer.user_id,
      bonus: refBonus,
      updated_at: new Date().toISOString(),
    });

    const { data: me } = await sb
      .from("credit_balance")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    const myBonus = (me?.bonus || 0) + REFERRAL_REWARD;
    const myCode = getOrCreateReferralCode(userId);
    await sb.from("credit_balance").upsert({
      user_id: userId,
      bonus: myBonus,
      referral_code: me?.referral_code || myCode,
      referred_by: referrer.user_id,
      daily_date: me?.daily_date || new Date().toISOString().slice(0, 10),
      daily_remaining: me?.daily_remaining ?? 5,
      daily_used: me?.daily_used ?? 0,
      updated_at: new Date().toISOString(),
    });

    addBonusCredits(userId, REFERRAL_REWARD);
    const credits = getCredits(userId);
    return NextResponse.json({
      ok: true,
      creditsAwarded: REFERRAL_REWARD,
      credits: {
        remaining: credits.remaining,
        bonus: myBonus,
        total: credits.remaining + myBonus,
      },
    });
  }

  const result = claimReferral(userId, normalized);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({
    ok: true,
    creditsAwarded: REFERRAL_REWARD,
    credits: {
      remaining: result.credits!.remaining,
      bonus: result.credits!.bonus,
      total: result.credits!.remaining + result.credits!.bonus,
    },
  });
}
