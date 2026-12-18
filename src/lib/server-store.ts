import type { BackendConfig } from "@/lib/utils";

type UserSecrets = {
  backend?: BackendConfig;
  geminiKey?: string;
  geminiModel?: string;
  provider?: string;
};

type CreditState = {
  date: string;
  remaining: number;
  used: number;
};

const DAILY_CREDITS = 5;

const globalStore = globalThis as unknown as {
  vibeSecrets?: Map<string, UserSecrets>;
  vibeCredits?: Map<string, CreditState>;
};

if (!globalStore.vibeSecrets) globalStore.vibeSecrets = new Map();
if (!globalStore.vibeCredits) globalStore.vibeCredits = new Map();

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
    const fresh: CreditState = { date: key, remaining: DAILY_CREDITS, used: 0 };
    globalStore.vibeCredits!.set(userId, fresh);
    return fresh;
  }
  return existing;
}

export function useCredit(userId: string): { ok: boolean; credits: CreditState } {
  const c = getCredits(userId);
  if (c.remaining <= 0) return { ok: false, credits: c };
  const next: CreditState = {
    date: c.date,
    remaining: c.remaining - 1,
    used: c.used + 1,
  };
  globalStore.vibeCredits!.set(userId, next);
  return { ok: true, credits: next };
}

export const DAILY_LIMIT = DAILY_CREDITS;
