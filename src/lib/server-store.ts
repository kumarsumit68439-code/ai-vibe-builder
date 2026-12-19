import type { BackendConfig } from "@/lib/utils";

type UserSecrets = {
  backend?: BackendConfig;
  geminiKey?: string;
  geminiModel?: string;
  provider?: string;
  envSecrets?: Record<string, string>;
};

type CreditState = {
  date: string;
  remaining: number;
  used: number;
  bonus: number;
};

const DAILY_CREDITS = 5;
const REFERRAL_BONUS = 100;

const globalStore = globalThis as unknown as {
  vibeSecrets?: Map<string, UserSecrets>;
  vibeCredits?: Map<string, CreditState>;
  vibeReferralCodes?: Map<string, string>;
  vibeUserCodes?: Map<string, string>;
  vibeReferred?: Set<string>;
};

if (!globalStore.vibeSecrets) globalStore.vibeSecrets = new Map();
if (!globalStore.vibeCredits) globalStore.vibeCredits = new Map();
if (!globalStore.vibeReferralCodes) globalStore.vibeReferralCodes = new Map();
if (!globalStore.vibeUserCodes) globalStore.vibeUserCodes = new Map();
if (!globalStore.vibeReferred) globalStore.vibeReferred = new Set();

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function getUserSecrets(userId: string): UserSecrets {
  return globalStore.vibeSecrets!.get(userId) || {};
}

export function setUserSecrets(userId: string, data: Partial<UserSecrets>) {
  const current = getUserSecrets(userId);
  globalStore.vibeSecrets!.set(userId, { ...current, ...data });
}

export function getCredits(userId: string): CreditState {
  const key = todayKey();
  const existing = globalStore.vibeCredits!.get(userId);
  if (!existing || existing.date !== key) {
    const fresh: CreditState = {
      date: key,
      remaining: DAILY_CREDITS,
      used: 0,
      bonus: existing?.bonus || 0,
    };
    globalStore.vibeCredits!.set(userId, fresh);
    return fresh;
  }
  return existing;
}

export function useCredit(userId: string): { ok: boolean; credits: CreditState } {
  const c = getCredits(userId);
  if (c.remaining > 0) {
    const next: CreditState = {
      ...c,
      remaining: c.remaining - 1,
      used: c.used + 1,
    };
    globalStore.vibeCredits!.set(userId, next);
    return { ok: true, credits: next };
  }
  if (c.bonus > 0) {
    const next: CreditState = { ...c, bonus: c.bonus - 1, used: c.used + 1 };
    globalStore.vibeCredits!.set(userId, next);
    return { ok: true, credits: next };
  }
  return { ok: false, credits: c };
}

export function addBonusCredits(userId: string, amount: number): CreditState {
  const c = getCredits(userId);
  const next = { ...c, bonus: c.bonus + amount };
  globalStore.vibeCredits!.set(userId, next);
  return next;
}

export function getOrCreateReferralCode(userId: string): string {
  const existing = globalStore.vibeUserCodes!.get(userId);
  if (existing) return existing;
  const code =
    "VB" +
    userId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase() +
    Math.random().toString(36).slice(2, 6).toUpperCase();
  globalStore.vibeUserCodes!.set(userId, code);
  globalStore.vibeReferralCodes!.set(code, userId);
  return code;
}

export function claimReferral(
  referredUserId: string,
  code: string
): { ok: boolean; error?: string; credits?: CreditState } {
  if (globalStore.vibeReferred!.has(referredUserId)) {
    return { ok: false, error: "Already claimed a referral" };
  }
  const referrerId = globalStore.vibeReferralCodes!.get(code.trim().toUpperCase());
  if (!referrerId) return { ok: false, error: "Invalid referral code" };
  if (referrerId === referredUserId) return { ok: false, error: "Cannot use your own code" };

  globalStore.vibeReferred!.add(referredUserId);
  addBonusCredits(referrerId, REFERRAL_BONUS);
  const referredCredits = addBonusCredits(referredUserId, REFERRAL_BONUS);
  return { ok: true, credits: referredCredits };
}

export const DAILY_LIMIT = DAILY_CREDITS;
export const REFERRAL_REWARD = REFERRAL_BONUS;
