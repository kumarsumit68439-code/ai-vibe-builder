"use client";

import { useEffect, useState } from "react";
import { Gift, Copy, ArrowLeft, Users } from "lucide-react";
import Link from "next/link";

export default function ClaimPage() {
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [reward, setReward] = useState(100);
  const [referredCount, setReferredCount] = useState(0);
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);
  const [credits, setCredits] = useState({
    remaining: 5,
    bonus: 0,
    total: 5,
    dailyLimit: 5,
    used: 0,
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const r = await fetch("/api/referrals");
    const d = await r.json();
    if (d.code) setCode(d.code);
    if (d.referralReward) setReward(d.referralReward);
    if (typeof d.referredCount === "number") setReferredCount(d.referredCount);
    if (d.alreadyClaimed) setAlreadyClaimed(true);
    if (d.credits) setCredits(d.credits);
  };

  useEffect(() => {
    load();
  }, []);

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setMsg("Code copied");
    setTimeout(() => setMsg(""), 2000);
  };

  const claim = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMsg("");
    try {
      const r = await fetch("/api/referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: input }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Claim failed");
      setMsg(`+${d.creditsAwarded} credits added!`);
      setAlreadyClaimed(true);
      if (d.credits) setCredits((c) => ({ ...c, ...d.credits }));
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-100 px-4 py-6 safe-area">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg font-semibold flex items-center gap-2">
              <Gift className="w-5 h-5 text-emerald-400" /> Credits & referrals
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-center">
            <div className="text-lg font-semibold text-emerald-400 tabular-nums">{credits.total}</div>
            <div className="text-[10px] text-zinc-500">Total</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-center">
            <div className="text-lg font-semibold tabular-nums">{credits.remaining}</div>
            <div className="text-[10px] text-zinc-500">Daily</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-center">
            <div className="text-lg font-semibold text-amber-400 tabular-nums">{credits.bonus}</div>
            <div className="text-[10px] text-zinc-500">Bonus</div>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Users className="w-4 h-4 text-emerald-400" /> Your invite code
          </div>
          <div className="flex gap-2">
            <div className="flex-1 h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 flex items-center font-mono text-sm">
              {code || "..."}
            </div>
            <button
              type="button"
              onClick={copy}
              className="h-11 px-3 rounded-xl border border-zinc-700 hover:bg-zinc-800"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-zinc-500">
            Share with friends. You and they each get{" "}
            <span className="text-emerald-400">{reward}</span> bonus credits.
          </p>
          <p className="text-xs text-zinc-500">Friends joined: {referredCount}</p>
        </div>

        <form onSubmit={claim} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="text-sm font-medium">Claim friend code</div>
          {alreadyClaimed ? (
            <p className="text-xs text-zinc-500">You already claimed a referral bonus.</p>
          ) : (
            <>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter referral code"
                className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-medium disabled:opacity-60"
              >
                {loading ? "Claiming..." : `Claim ${reward} free credits`}
              </button>
            </>
          )}
          {error && <p className="text-xs text-red-400">{error}</p>}
          {msg && <p className="text-xs text-emerald-400">{msg}</p>}
        </form>
      </div>
    </div>
  );
}
