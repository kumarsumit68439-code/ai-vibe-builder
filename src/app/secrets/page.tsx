"use client";

import { useEffect, useState } from "react";
import { KeyRound, Plus, Trash2, ArrowLeft, Shield } from "lucide-react";
import Link from "next/link";

type SecretRow = { id: string; key: string; createdAt?: string | null };

export default function SecretsPage() {
  const [secrets, setSecrets] = useState<SecretRow[]>([]);
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/secrets");
      const d = await r.json();
      setSecrets(d.secrets || []);
    } catch {
      setError("Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMsg("");
    try {
      const r = await fetch("/api/secrets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Save failed");
      setKey("");
      setValue("");
      setMsg("Secret saved. AI can use it; value is never shown again.");
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (k: string) => {
    await fetch(`/api/secrets?key=${encodeURIComponent(k)}`, { method: "DELETE" });
    await load();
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
              <KeyRound className="w-5 h-5 text-emerald-400" /> Environment secrets
            </h1>
            <p className="text-xs text-zinc-500">Stored in your account DB. Values never shown after save.</p>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-zinc-400 bg-zinc-900 border border-zinc-800 rounded-xl p-3">
          <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          AI can use these as env vars when generating code. Values never appear in chat or list.
        </div>

        <form onSubmit={add} className="space-y-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
          <input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="KEY_NAME e.g. STRIPE_SECRET"
            className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
          />
          <input
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Secret value"
            className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          {msg && <p className="text-xs text-emerald-400">{msg}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" /> {saving ? "Saving..." : "Add secret"}
          </button>
        </form>

        <div className="space-y-2">
          <h2 className="text-xs text-zinc-500 uppercase tracking-wide">Your keys</h2>
          {loading && <p className="text-sm text-zinc-500">Loading...</p>}
          {!loading && secrets.length === 0 && (
            <p className="text-sm text-zinc-500">No secrets yet.</p>
          )}
          {secrets.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-zinc-800 bg-zinc-900"
            >
              <span className="text-sm font-mono text-zinc-200">{s.key}</span>
              <button
                onClick={() => remove(s.key)}
                className="p-1.5 rounded text-zinc-500 hover:text-red-400 hover:bg-zinc-800"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
