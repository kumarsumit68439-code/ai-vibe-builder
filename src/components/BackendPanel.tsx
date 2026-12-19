"use client";

import { useState } from "react";
import { Database, Check, X } from "lucide-react";
import { BackendConfig, BackendType, cn } from "@/lib/utils";

interface BackendPanelProps {
  config: BackendConfig;
  onChange: (config: BackendConfig) => void;
  onClose: () => void;
}

const BACKENDS: { type: BackendType; label: string; desc: string }[] = [
  { type: "supabase", label: "Supabase", desc: "Postgres + Auth + Storage" },
  { type: "neon", label: "Neon", desc: "Serverless Postgres" },
  { type: "mongodb", label: "MongoDB", desc: "Document database" },
  { type: "firebase", label: "Firebase", desc: "Auth + Firestore + more" },
  { type: "none", label: "None", desc: "No backend connected" },
];

export default function BackendPanel({ config, onChange, onClose }: BackendPanelProps) {
  const [local, setLocal] = useState<BackendConfig>(config);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/backend-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backend: local }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save");
      }
      onChange({ type: local.type });
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <span className="font-medium text-zinc-100">Connect Backend</span>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-zinc-800 text-zinc-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            {BACKENDS.map((b) => (
              <button
                key={b.type}
                onClick={() => setLocal({ ...local, type: b.type })}
                className={cn(
                  "text-left px-3 py-2.5 rounded-xl border text-sm transition",
                  local.type === b.type
                    ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-300"
                    : "border-zinc-700 bg-zinc-800/50 text-zinc-300 hover:border-zinc-600"
                )}
              >
                <div className="font-medium">{b.label}</div>
                <div className="text-xs opacity-70 mt-0.5">{b.desc}</div>
              </button>
            ))}
          </div>

          {local.type === "supabase" && (
            <div className="space-y-3">
              <Field label="Project URL" value={local.supabaseUrl || ""} onChange={(v) => setLocal({ ...local, supabaseUrl: v })} placeholder="https://xxxx.supabase.co" />
              <Field label="Anon Key" value={local.supabaseAnonKey || ""} onChange={(v) => setLocal({ ...local, supabaseAnonKey: v })} placeholder="eyJ..." secret />
              <Field label="Service Role Key (optional)" value={local.supabaseServiceKey || ""} onChange={(v) => setLocal({ ...local, supabaseServiceKey: v })} placeholder="eyJ..." secret />
            </div>
          )}
          {local.type === "neon" && (
            <Field label="Connection String" value={local.neonConnectionString || ""} onChange={(v) => setLocal({ ...local, neonConnectionString: v })} placeholder="postgresql://..." secret />
          )}
          {local.type === "mongodb" && (
            <Field label="MongoDB URI" value={local.mongoUri || ""} onChange={(v) => setLocal({ ...local, mongoUri: v })} placeholder="mongodb+srv://..." secret />
          )}
          {local.type === "firebase" && (
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Firebase Config (JSON)</label>
              <textarea
                value={local.firebaseConfig || ""}
                onChange={(e) => setLocal({ ...local, firebaseConfig: e.target.value })}
                rows={6}
                className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs text-zinc-200 font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                placeholder='{"apiKey":"..."}'
              />
            </div>
          )}
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-zinc-800">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg text-zinc-400 hover:bg-zinc-800">Cancel</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 disabled:opacity-60">
            <Check className="w-4 h-4" /> {saving ? "Saving..." : "Save Connection"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, secret }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; secret?: boolean }) {
  return (
    <div>
      <label className="block text-xs text-zinc-400 mb-1.5">{label}</label>
      <input
        type={secret ? "password" : "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
      />
    </div>
  );
}
